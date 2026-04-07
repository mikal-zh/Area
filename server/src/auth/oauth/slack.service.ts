import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "src/db/prisma.service";
import { BaseService } from "../base-service";

@Injectable()
export class SlackService extends BaseService {
  protected readonly logger = new Logger(SlackService.name);
  public readonly provider = OauthProviders.SLACK;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://slack.com/oauth/v2/authorize";
  protected readonly tokenEndpoint = "https://slack.com/api/oauth.v2.access";
  private readonly infoEndpoint = "https://slack.com/api/users.identity";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService
  ) {
    super(prisma);
    this.clientId = configService.get("SLACK_ID")!;
    this.clientSecret = configService.get("SLACK_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/slack/auth/callback`,
    };
  }

  getAuthUrl() {
    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: "openid email profile",
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async getServiceAuthUrl(userId?: number) {
    const service = await this.prisma.service.findUnique({
      where: { name: "slack" },
      include: {
        action: true,
        reaction: true,
      },
    });

    if (!service) {
      throw new Error(`Service slack not found`);
    }

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));

    const defaultScopes = ["openid", "email", "profile"];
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
        "SLACK: Exchanging authorization code for access token..."
      );
      const tokenResponse = await axios.post(
        this.tokenEndpoint,
        querystring.stringify({
          client_id: this.clientId,
          client_secret: this.clientSecret,
          code,
          grant_type: "authorization_code",
          redirect_uri: this.queryParams.redirect_uri,
        }),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching Slack user profile...");
      const profileResponse = await axios.get(this.infoEndpoint, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      const slackUser = profileResponse.data;
      this.logger.log("==> User info:", slackUser);

      const normalizedUser = {
        id: slackUser.user?.id,
        name: slackUser.user?.name,
        email: slackUser.user?.email,
        picture: slackUser.user?.image_192,
      };

      if (state === "login") {
        return await this.oauthService.createOrUpdateUser(
          this.provider,
          normalizedUser,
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
          where: { name: "slack" },
        });
        if (!service) throw new Error(`No service found with name "slack"`);

        await this.oauthService.storeServiceData(
          this.provider,
          user.id,
          service.id,
          String(normalizedUser.id),
          tokenData
        );

        this.logger.log(
          `[${this.provider}] Stored service connection for user ${user.email}`
        );
      }

      return { user: normalizedUser, accessToken: tokenData.access_token };
    } catch (error) {
      this.logger.error("Slack OAuth Error:", {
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
