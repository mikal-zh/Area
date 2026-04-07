import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "src/db/prisma.service";
import { BaseService } from "../base-service";

@Injectable()
export class RedditService extends BaseService {
  protected readonly logger = new Logger(RedditService.name);
  public readonly provider = OauthProviders.REDDIT;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://www.reddit.com/api/v1/authorize";
  protected readonly tokenEndpoint =
    "https://www.reddit.com/api/v1/access_token";
  private readonly infoEndpoint = "https://oauth.reddit.com/api/v1/me";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService
  ) {
    super(prisma);
    this.clientId = configService.get("REDDIT_ID")!;
    this.clientSecret = configService.get("REDDIT_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/reddit/auth/callback`,
    };
  }

  getAuthUrl() {
    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: "identity",
      duration: "permanent",
      state: "login",
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async getServiceAuthUrl(userId?: number) {
    const service = await this.prisma.service.findUnique({
      where: { name: "reddit" },
      include: {
        action: true,
        reaction: true,
      },
    });

    if (!service) throw new Error(`Service reddit not found`);

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));

    const defaultScopes = ["identity"];
    const finalScopes = Array.from(new Set([...defaultScopes, ...allScopes]));
    const stateValue =
      typeof userId === "number" ? `service:${userId}` : "service";

    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: finalScopes.join(" "),
      duration: "permanent",
      state: stateValue,
    };

    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async handleCallback(code: string, state: string, userId?: number) {
    try {
      this.logger.log(
        "REDDIT: Exchanging authorization code for access token..."
      );

      const tokenResponse = await axios.post(
        this.tokenEndpoint,
        querystring.stringify({
          grant_type: "authorization_code",
          code,
          redirect_uri: this.queryParams.redirect_uri,
        }),
        {
          auth: {
            username: this.clientId,
            password: this.clientSecret,
          },
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "Area_web/1.0",
          },
        }
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching Reddit user profile...");
      const profileResponse = await axios.get(this.infoEndpoint, {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "User-Agent": "Area_web/1.0",
        },
      });

      const userData = profileResponse.data;
      this.logger.log("==> User info:", userData);

      if (state === "login") {
        return await this.oauthService.createOrUpdateUser(
          this.provider,
          userData,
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
          where: { name: "reddit" },
        });
        if (!service) throw new Error(`No service found with name "reddit"`);

        const data = await this.oauthService.storeServiceData(
          this.provider,
          user.id,
          service.id,
          String(userData.id),
          tokenData
        );

        this.logger.log(
          `[${this.provider}] Stored service connection for user ${user.email} (username: ${userData.name})`
        );
      }
    } catch (error) {
      this.logger.error("Reddit OAuth Error:", {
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
