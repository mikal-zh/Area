import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "src/db/prisma.service";
import { BaseService } from "../base-service";

@Injectable()
export class GoogleService extends BaseService {
  protected readonly logger = new Logger(GoogleService.name);
  public readonly provider = OauthProviders.GOOGLE;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://accounts.google.com/o/oauth2/v2/auth";
  protected readonly tokenEndpoint = "https://oauth2.googleapis.com/token";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService,
  ) {
    super(prisma);
    this.clientId = configService.get("GOOGLE_ID")!;
    this.clientSecret = configService.get("GOOGLE_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/google/auth/callback`,
    };
  }

  async getAuthUrl() {
    const service = await this.prisma.service.findUnique({
      where: { name: "google" },
      include: { action: true, reaction: true },
    });

    const defaultScopes = ["email", "profile"];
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
      where: { name: "google" },
      include: {
        action: true,
        reaction: true,
      },
    });

    if (!service) {
      throw new Error(`Service ${"google"} not found`);
    }

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));

    const defaultScopes = ["email", "profile"];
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
        "GOOGLE: Exchanging authorization code for access token...",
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
      const profileResponse = await axios.get(
        `https://www.googleapis.com/oauth2/v3/userinfo?alt=json&access_token=${tokenData.access_token}`,
      );

      const userData = profileResponse.data;
      this.logger.log("==> User info:", userData);

      if (state === "login") {
        return await this.oauthService.createOrUpdateUser(
          this.provider,
          userData,
          tokenData,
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
          where: { name: "google" },
        });

        if (!service) {
          throw new Error(`No service found with name "google"`);
        }

        await this.oauthService.storeServiceData(
          this.provider,
          user.id,
          service.id,
          String(userData.sub || userData.id),
          tokenData
        );

        this.logger.log(
          `[${this.provider}] Stored service connection for user ${user.email} (scopes: ${tokenData.scope.split(" ").join(", ")})`,
        );
      }
    } catch (error) {
      this.logger.error("Google OAuth Error:", {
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
