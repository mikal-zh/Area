import { Injectable, Logger } from "@nestjs/common";
import axios, { get } from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "src/db/prisma.service";
import { BaseService } from "../base-service";

@Injectable()
export class DiscordService extends BaseService {
  protected readonly logger = new Logger(DiscordService.name);
  public readonly provider = OauthProviders.DISCORD;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://discord.com/oauth2/authorize";
  protected readonly tokenEndpoint = "https://discord.com/api/oauth2/token";
  private readonly infoUrl = "https://discord.com/api/users/@me";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService
  ) {
    super(prisma);
    this.clientId = configService.get("DISCORD_ID")!;
    this.clientSecret = configService.get("DISCORD_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/discord/auth/callback`,
    };
  }

  async getAuthUrl() {
    const service = await this.prisma.service.findUnique({
      where: { name: "discord" },
      include: { action: true, reaction: true },
    });

    const defaultScopes = ["identify", "email"];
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
    this.logger.log(`[getServiceAuthUrl] Called with userId: ${userId}`);

    const service = await this.prisma.service.findUnique({
      where: { name: "discord" },
      include: { action: true, reaction: true },
    });

    if (!service) throw new Error("Service discord not found");

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));
    const defaultScopes = ["identify", "email"];
    const finalScopes = Array.from(new Set([...defaultScopes, ...allScopes]));

    // If we have a userId, embed it in the state so the callback can identify the user
    const stateValue =
      typeof userId === "number" ? `service:${userId}` : "service";
    this.logger.log(`[getServiceAuthUrl] Generated state: ${stateValue}`);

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
        "DISCORD: Exchanging authorization code for access token..."
      );
      const tokenResponse = await axios.post(
        this.tokenEndpoint,
        querystring.stringify({
          client_id: this.clientId,
          client_secret: this.clientSecret,
          redirect_uri: this.queryParams.redirect_uri,
          grant_type: "authorization_code",
          code,
        }),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching user profile...");
      const profileResponse = await axios.get(this.infoUrl, {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      });

      const userData = profileResponse.data;

      if (state === "login") {
        return await this.oauthService.createOrUpdateUser(
          this.provider,
          userData,
          tokenData
        );
      }
      // Accept both plain 'service' and 'service:<userId>' states
      if (state === "service" || (state && state.startsWith("service:"))) {
        // Use the userId from JWT token instead of looking up by email
        if (!userId)
          throw new Error("User ID is required for service connection");

        const user = await this.prisma.user.findUnique({
          where: { id: userId },
        });
        if (!user) throw new Error(`No user found with ID ${userId}`);

        const service = await this.prisma.service.findUnique({
          where: { name: "discord" },
        });
        if (!service) throw new Error("No service found with name discord");

        await this.oauthService.storeServiceData(
          this.provider,
          user.id,
          service.id,
          String(userData.id),
          tokenData
        );

        this.logger.log(
          `[${this.provider}] Stored service connection for user ${user.email} (scopes: ${tokenData.scope?.split(" ").join(", ")})`
        );
      }

      return { user: userData, accessToken: tokenData.access_token };
    } catch (error) {
      this.logger.error("Discord OAuth Error:", {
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
