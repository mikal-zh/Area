import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders, Prisma } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { BaseService } from "../base-service";
import { PrismaService } from "src/db/prisma.service";

@Injectable()
export class LinkedinService extends BaseService {
  protected readonly logger = new Logger(LinkedinService.name);
  public readonly provider = OauthProviders.LINKEDIN;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://www.linkedin.com/oauth/v2/authorization";
  protected readonly tokenEndpoint =
    "https://www.linkedin.com/oauth/v2/accessToken";
  private readonly userInfoEndpoint = "https://api.linkedin.com/v2/userinfo";
  private readonly legacyEmailEndpoint =
    "https://api.linkedin.com/v2/emailAddress?q=members&projection=(elements*(handle~))";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService,
  ) {
    super(prisma);
    this.clientId = configService.get("LINKEDIN_ID")!;
    this.clientSecret = configService.get("LINKEDIN_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/linkedin/auth/callback`,
    };
  }

  getAuthUrl() {
    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: "openid email profile",
      state: "login",
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async getServiceAuthUrl(userId?: number) {
    const service = await this.prisma.service.findUnique({
      where: { name: "linkedin" },
      include: { action: true, reaction: true },
    });

    if (!service) throw new Error("Service linkedin not found");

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
        "LINKEDIN: Exchanging authorization code for access token..."
      );
      const tokenResponse = await axios.post(
        this.tokenEndpoint,
        querystring.stringify({
          grant_type: "authorization_code",
          code,
          redirect_uri: this.queryParams.redirect_uri,
          client_id: this.clientId,
          client_secret: this.clientSecret,
        }),
        {
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
        }
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching user profile from OpenID Connect userinfo endpoint...");
      const profileResponse = await axios.get(this.userInfoEndpoint, {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: "application/json",
        },
      });

      const userInfo = profileResponse.data;
      this.logger.log("==> User info received:", userInfo);

      const normalizedUserData = {
        id: userInfo.sub || userInfo.id,
        firstName: userInfo.given_name || userInfo.localizedFirstName,
        lastName: userInfo.family_name || userInfo.localizedLastName,
        email: userInfo.email,
        picture: userInfo.picture,
      };

      if (state === "login") {
        const result = await this.oauthService.createOrUpdateUser(
          OauthProviders.LINKEDIN,
          normalizedUserData,
          tokenData
        );
        return result;
      }

      if (state?.startsWith("service")) {
        if (!userId) {
          throw new Error("User ID is required for service connection");
        }

        const user = await this.prisma.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          throw new Error(`No user found with ID ${userId}`);
        }

        const service = await this.prisma.service.findUnique({
          where: { name: "linkedin" },
        });

        if (!service) {
          throw new Error(`No service found with name "linkedin"`);
        }

        await this.oauthService.storeServiceData(
          this.provider,
          user.id,
          service.id,
          String(normalizedUserData.id),
          tokenData
        );

        this.logger.log(
          `[${this.provider}] Stored service connection for user ${user.email} (scopes: ${tokenData.scope})`
        );

        return {
          user: { id: user.id, email: user.email },
          accessToken: tokenData.access_token,
        };
      }

      return { user: normalizedUserData, accessToken: tokenData.access_token };
    } catch (error) {
      this.logger.error("LinkedIn OAuth Error:", {
        message: error?.message,
        status: error?.response?.status,
        statusText: error?.response?.statusText,
        data: error?.response?.data,
        endpoint: error?.config?.url,
      });
      throw error;
    }
  }
}
