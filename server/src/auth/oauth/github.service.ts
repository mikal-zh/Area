import { Injectable, Logger } from "@nestjs/common";
import axios, { get } from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { BaseService } from "../base-service";
import { PrismaService } from "src/db/prisma.service";

@Injectable()
export class GithubService extends BaseService {
  protected readonly logger = new Logger(GithubService.name);
  public readonly provider = OauthProviders.GITHUB;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://github.com/login/oauth/authorize";
  protected readonly tokenEndpoint =
    "https://github.com/login/oauth/access_token";
  private readonly infoUrl = "https://api.github.com/user";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService
  ) {
    super(prisma);
    this.clientId = configService.get("GITHUB_ID")!;
    this.clientSecret = configService.get("GITHUB_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/github/auth/callback`,
    };
  }

  async getAuthUrl() {
    const service = await this.prisma.service.findUnique({
      where: { name: "github" },
      include: { action: true, reaction: true },
    });

    const defaultScopes = ["user:email", "repo"];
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
      where: { name: "github" },
      include: { action: true, reaction: true },
    });

    if (!service) throw new Error(`Service github not found`);

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));
    const defaultScopes = ["user:email", "repo"];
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
        "GITHUB: Exchanging authorization code for access token...",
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
        },
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching user profile...");
      const profileResponse = await axios.get(this.infoUrl, {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "User-Agent": "Area_web/1.0",
          Accept: "application/vnd.github+json",
        },
      });

      const userData = profileResponse.data;

      if (!userData.email) {
        const emailResponse = await axios.get(
          "https://api.github.com/user/emails",
          {
            headers: {
              Authorization: `Bearer ${tokenData.access_token}`,
              "User-Agent": "Area_web/1.0",
              Accept: "application/vnd.github+json",
            },
          }
        );
        const primaryEmail = emailResponse.data.find(
          (email: any) => email.primary && email.verified
        );
        if (primaryEmail) userData.email = primaryEmail.email;
        else throw new Error("No verified primary email found for GitHub user");
      }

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

        if (!user) {
          throw new Error(`No user found with ID ${userId}`);
        }

        const service = await this.prisma.service.findUnique({
          where: { name: "github" },
        });
        if (!service) throw new Error(`No service found with name github`);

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
      this.logger.error("GitHub OAuth Error:", {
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
