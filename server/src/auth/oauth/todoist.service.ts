// todoist.service.ts
import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "src/db/prisma.service";

@Injectable()
export class TodoistService {
  private readonly logger = new Logger(TodoistService.name);
  public readonly provider = OauthProviders.TODOIST;
  private readonly oAuthApi = "https://todoist.com/oauth/authorize";
  private readonly tokenEndpoint = "https://todoist.com/oauth/access_token";
  private readonly userInfoEndpoint =
    "https://api.todoist.com/rest/v2/users/me";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService
  ) {
    this.queryParams = {
      client_id: configService.get("TODOIST_ID"),
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/todoist/auth/callback`,
    };
  }

  getAuthUrl() {
    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: "data:read_write",
      state: "login",
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async getServiceAuthUrl(userId?: number) {
    const service = await this.prisma.service.findUnique({
      where: { name: "todoist" },
      include: {
        action: true,
        reaction: true,
      },
    });

    if (!service) {
      throw new Error(`Service todoist not found`);
    }

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));

    const defaultScopes = ["data:read_write"];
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
        "TODOIST: Exchanging authorization code for access token..."
      );
      const tokenResponse = await axios.post(
        this.tokenEndpoint,
        querystring.stringify({
          client_id: this.queryParams.client_id,
          client_secret: this.configService.get("TODOIST_SECRET"),
          code,
          redirect_uri: this.queryParams.redirect_uri,
        }),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching user profile...");
      const profileResponse = await axios.get(this.userInfoEndpoint, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      const userInfo = profileResponse.data;
      this.logger.log("==> User info:", userInfo);

      const normalizedUser = {
        id: userInfo.id,
        email: userInfo.email,
        fullName: userInfo.full_name,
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
          where: { name: "todoist" },
        });
        if (!service) throw new Error(`No service found with name "todoist"`);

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
      this.logger.error("Todoist OAuth Error:", {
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
