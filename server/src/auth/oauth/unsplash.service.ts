import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "src/db/prisma.service";
import { BaseService } from "../base-service";

@Injectable()
export class UnsplashService extends BaseService {
  protected readonly logger = new Logger(UnsplashService.name);
  public readonly provider = OauthProviders.UNSPLASH;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://unsplash.com/oauth/authorize";
  protected readonly tokenEndpoint = "https://unsplash.com/oauth/token";
  private readonly infoEndpoint = "https://api.unsplash.com/me";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService
  ) {
    super(prisma);
    this.clientId = configService.get("UNSPLASH_ID")!;
    this.clientSecret = configService.get("UNSPLASH_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/unsplash/auth/callback`,
    };
  }

  getAuthUrl() {
    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: "public read_user",
      state: "login",
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async getServiceAuthUrl(userId?: number) {
    const service = await this.prisma.service.findUnique({
      where: { name: "unsplash" },
      include: {
        action: true,
        reaction: true,
      },
    });

    if (!service) {
      throw new Error(`Service unsplash not found`);
    }

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));

    const defaultScopes = ["public", "read_user"];
    const finalScopes = Array.from(new Set([...defaultScopes, ...allScopes]));

    const stateValue = userId ? `service:${userId}` : "service";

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
        "UNSPLASH: Exchanging authorization code for access token..."
      );
      const tokenResponse = await axios.post(
        this.tokenEndpoint,
        querystring.stringify({
          client_id: this.clientId,
          client_secret: this.clientSecret,
          redirect_uri: this.queryParams.redirect_uri,
          code,
          grant_type: "authorization_code",
        }),
        {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json",
          },
        }
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching user profile...");
      const profileResponse = await axios.get(this.infoEndpoint, {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "Accept-Version": "v1",
        },
      });

      const userData = profileResponse.data;
      this.logger.log("==> User info:", userData);

      const normalizedUserData = {
        id: userData.id,
        username: userData.username,
        name: userData.name,
        email: userData.email ?? `${userData.username}@unsplash.local`,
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
        if (!user) throw new Error(`No user found with ID ${userId}`);

        const service = await this.prisma.service.findUnique({
          where: { name: "unsplash" },
        });
        if (!service) throw new Error(`No service found with name "unsplash"`);

        await this.oauthService.storeServiceData(
          this.provider,
          user.id,
          service.id,
          String(userData.id),
          tokenData
        );

        this.logger.log(
          `[${this.provider}] Stored service connection for user ${user.email}`,
        );
      }
    } catch (error) {
      this.logger.error("Unsplash OAuth Error:", {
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
