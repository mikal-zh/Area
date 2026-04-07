import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { BaseService } from "../base-service";
import { PrismaService } from "src/db/prisma.service";

@Injectable()
export class CalendlyService extends BaseService {
  protected readonly logger = new Logger(CalendlyService.name);
  public readonly provider = OauthProviders.CALENDLY;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://auth.calendly.com/oauth/authorize";
  protected readonly tokenEndpoint = "https://auth.calendly.com/oauth/token";
  private readonly infoEndpoint = "https://api.calendly.com/users/me";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService
  ) {
    super(prisma);
    this.clientId = configService.get("CALENDLY_ID")!;
    this.clientSecret = configService.get("CALENDLY_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/calendly/auth/callback`,
    };
  }

  getAuthUrl() {
    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: "default",
      state: "login",
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async getServiceAuthUrl(userId?: number) {
    const service = await this.prisma.service.findUnique({
      where: { name: "calendly" },
      include: { action: true, reaction: true },
    });

    if (!service) throw new Error("Service calendly not found");

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));
    const defaultScopes = ["default"];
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
        "CALENDLY: Exchanging authorization code for access token..."
      );

      const tokenResponse = await axios.post(
        this.tokenEndpoint,
        querystring.stringify({
          grant_type: "authorization_code",
          code,
          redirect_uri: this.queryParams.redirect_uri,
          client_id: this.queryParams.client_id,
          client_secret: this.clientSecret,
        }),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching user profile...");
      const profileResponse = await axios.get(this.infoEndpoint, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      const calendlyUser = profileResponse.data;
      const normalizedUserData = {
        id: calendlyUser.resource.uri.split("/").pop(),
        name: calendlyUser.resource.name,
        email: calendlyUser.resource.email,
      };

      if (state === "login") {
        return await this.oauthService.createOrUpdateUser(
          this.provider,
          normalizedUserData,
          tokenData
        );
      }

      if (state?.startsWith("service")) {
        if (!userId) {
          throw new Error("User ID is required for service connection");
        }

        const user = await this.prisma.user.findUnique({
          where: { id: userId },
        });
        if (!user)
          throw new Error(`No user found with ID ${userId}`);

        const service = await this.prisma.service.findUnique({
          where: { name: "calendly" },
        });
        if (!service) throw new Error("Service calendly not found");

        await this.oauthService.storeServiceData(
          this.provider,
          user.id,
          service.id,
          String(normalizedUserData.id),
          tokenData
        );

        this.logger.log(
          `[CALENDLY] Service connection stored for ${user.email}`
        );
      }

      return { user: normalizedUserData, accessToken: tokenData.access_token };
    } catch (error) {
      this.logger.error("Calendly OAuth Error:", {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        endpoint: error.config?.url,
      });
      throw error;
    }
  }
}
