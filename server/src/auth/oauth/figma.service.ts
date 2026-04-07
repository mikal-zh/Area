import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { BaseService } from "../base-service";
import { PrismaService } from "src/db/prisma.service";

@Injectable()
export class FigmaService extends BaseService {
  protected readonly logger = new Logger(FigmaService.name);
  public readonly provider = OauthProviders.FIGMA;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://www.figma.com/oauth/authorize";
  protected readonly tokenEndpoint = "https://www.figma.com/api/oauth/token";
  private readonly infoEndpoint = "https://api.figma.com/v1/me";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService
  ) {
    super(prisma);
    this.clientId = configService.get("FIGMA_ID")!;
    this.clientSecret = configService.get("FIGMA_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/figma/auth/callback`,
    };
  }

  getAuthUrl() {
    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: "current_user:read",
      state: "login",
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async getServiceAuthUrl(userId?: number) {
    const service = await this.prisma.service.findUnique({
      where: { name: "figma" },
      include: { action: true, reaction: true },
    });

    if (!service) {
      throw new Error("Service figma not found");
    }

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));

    const defaultScopes = ["current_user:read"];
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
        "FIGMA: Exchanging authorization code for access token..."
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
        {
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
        }
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching Figma user profile...");
      const profileResponse = await axios.get(this.infoEndpoint, {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      });

      const figmaUser = profileResponse.data;
      this.logger.log("==> User info:", figmaUser);

      const normalizedUserData = {
        id: figmaUser.id,
        name: figmaUser.handle,
        email: figmaUser.email,
        avatarUrl: figmaUser.img_url,
      };

      if (state === "login") {
        return await this.oauthService.createOrUpdateUser(
          OauthProviders.FIGMA,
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

        if (!user) {
          throw new Error(`No user found with ID ${userId}`);
        }

        const service = await this.prisma.service.findUnique({
          where: { name: "figma" },
        });

        if (!service) {
          throw new Error('No service found with name "figma"');
        }

        await this.oauthService.storeServiceData(
          OauthProviders.FIGMA,
          user.id,
          service.id,
          String(figmaUser.id),
          tokenData
        );

        this.logger.log(
          `[FIGMA] Stored service connection for user ${user.email}`
        );
      }

      return undefined;
    } catch (error) {
      this.logger.error("Figma OAuth Error:", {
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
