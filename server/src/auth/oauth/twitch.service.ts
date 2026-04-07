import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { BaseService } from "../base-service";
import { PrismaService } from "src/db/prisma.service";

@Injectable()
export class TwitchService extends BaseService {
  protected readonly logger = new Logger(TwitchService.name);
  public readonly provider = OauthProviders.TWITCH;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://id.twitch.tv/oauth2/authorize";
  protected readonly tokenEndpoint = "https://id.twitch.tv/oauth2/token";
  private readonly infoEndpoint = "https://api.twitch.tv/helix/users";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService
  ) {
    super(prisma);
    this.clientId = configService.get("TWITCH_ID")!;
    this.clientSecret = configService.get("TWITCH_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${this.configService.get("VITE_BACKEND_ADDRESS")}/twitch/auth/callback`,
    };
  }

  async getAuthUrl() {
    const service = await this.prisma.service.findUnique({
      where: { name: "twitch" },
      include: { action: true, reaction: true },
    });

    const defaultScopes = ["user:read:email"];
    let finalScopes = defaultScopes;

    if (service) {
      const actionScopes = service.action.flatMap((a) => a.scope || []);
      const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
      const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));
      finalScopes = Array.from(new Set([...defaultScopes, ...allScopes]));
    }

    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: finalScopes.join(" "),
      state: "login",
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async getServiceAuthUrl(userId?: number) {
    const service = await this.prisma.service.findUnique({
      where: { name: "twitch" },
      include: {
        action: true,
        reaction: true,
      },
    });

    if (!service) {
      throw new Error(`Service twitch not found`);
    }

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));

    const defaultScopes = ["user:read:email"];
    const finalScopes = Array.from(new Set([...defaultScopes, ...allScopes]));

    const stateValue =
      typeof userId === "number" ? `service:${userId}` : "service";

    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: finalScopes.join(" "),
      state: stateValue,
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async handleCallback(code: string, state: string, userId?: number) {
    try {
      this.logger.log(
        "TWITCH: Exchanging authorization code for access token..."
      );
      const tokenResponse = await axios.post(
        this.tokenEndpoint,
        querystring.stringify({
          ...this.queryParams,
          client_secret: this.clientSecret,
          grant_type: "authorization_code",
          code,
        }),
        {
          headers: {
            Accept: "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
          },
        }
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching user profile...");
      const profileResponse = await axios.get(this.infoEndpoint, {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "Client-Id": this.clientId,
          "User-Agent": "Area_web",
        },
      });

      const userData = profileResponse.data;
      const twitchUser = userData.data && userData.data[0];
      if (!twitchUser || !twitchUser.email) {
        throw new Error(
          "No email found in Twitch user data. Make sure user:read:email scope is granted."
        );
      }

      const normalizedUserData = {
        id: twitchUser.id,
        email: twitchUser.email,
        login: twitchUser.login,
        display_name: twitchUser.display_name,
      };

      if (state === "login") {
        return await this.oauthService.createOrUpdateUser(
          this.provider,
          normalizedUserData,
          tokenData
        );
      }

      if (state?.startsWith("service")) {
        if (!userId)
          throw new Error("User ID is required for service connection");

        const user = await this.prisma.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          throw new Error(`No user found with ID ${userId}`);
        }

        const service = await this.prisma.service.findUnique({
          where: { name: "twitch" },
        });

        if (!service) {
          throw new Error(`No service found with name "twitch"`);
        }

        await this.oauthService.storeServiceData(
          this.provider,
          user.id,
          service.id,
          String(userData.sub || userData.id),
          tokenData
        );

        this.logger.log(
          `[${this.provider}] Stored service connection for user ID ${userId}`
        );
      }

      return { user: normalizedUserData, accessToken: tokenData.access_token };
    } catch (error) {
      this.logger.error("Twitch OAuth Error:", {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        endpoint: error.config?.url,
      });
      throw error;
    }
  }
}
