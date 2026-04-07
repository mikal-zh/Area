import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { BaseService } from "../base-service";
import { PrismaService } from "src/db/prisma.service";

@Injectable()
export class StravaService extends BaseService {
  protected readonly logger = new Logger(StravaService.name);
  public readonly provider = OauthProviders.STRAVA;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://www.strava.com/oauth/authorize";
  protected readonly tokenEndpoint = "https://www.strava.com/oauth/token";
  private readonly infoEndpoint = "https://www.strava.com/api/v3/athlete";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService,
  ) {
    super(prisma);
    this.clientId = configService.get("STRAVA_ID")!;
    this.clientSecret = configService.get("STRAVA_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/strava/auth/callback`,
    };
  }

  getAuthUrl() {
    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: "profile:read_all",
      state: "login",
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async getServiceAuthUrl(userId?: number) {
    const service = await this.prisma.service.findUnique({
      where: { name: "strava" },
      include: {
        action: true,
        reaction: true,
      },
    });

    if (!service) {
      throw new Error(`Service strava not found`);
    }

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));

    const defaultScopes = ["profile:read_all"];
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
        "STRAVA: Exchanging authorization code for access token...",
      );
      const tokenResponse = await axios.post(
        this.tokenEndpoint,
        querystring.stringify({
          client_id: this.clientId,
          client_secret: this.clientSecret,
          code,
          grant_type: "authorization_code",
        }),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching Strava user profile...");
      const profileResponse = await axios.get(this.infoEndpoint, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      const stravaUser = profileResponse.data;
      this.logger.log("==> User info:", stravaUser);

      const normalizedUser = {
        id: stravaUser.id,
        firstname: stravaUser.firstname,
        lastname: stravaUser.lastname,
        username: stravaUser.username,
        email: stravaUser.email ?? `${stravaUser.id}@strava.local`,
      };

      if (state === "login") {
        return await this.oauthService.createOrUpdateUser(
          this.provider,
          normalizedUser,
          tokenData,
        );
      }

      if (state?.startsWith("service")) {
        if (!userId)
          throw new Error("User ID is required for service connection");

        const user = await this.prisma.user.findUnique({
          where: { id: userId },
        });
        if (!user) throw new Error(`No user found with ID ${userId}`);

        const service = await this.prisma.service.findUnique({
          where: { name: "strava" },
        });
        if (!service) throw new Error(`No service found with name "strava"`);

        await this.oauthService.storeServiceData(
          this.provider,
          user.id,
          service.id,
          String(normalizedUser.id),
          tokenData,
        );
        this.logger.log(
          `[${this.provider}] Stored service connection for user ${user.email}`
        );
      }

      return { user: normalizedUser, accessToken: tokenData.access_token };
    } catch (error) {
      this.logger.error("Strava OAuth Error:", {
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
