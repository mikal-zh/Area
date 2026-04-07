import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { BaseService } from "../base-service";
import { PrismaService } from "src/db/prisma.service";

@Injectable()
export class DropboxService extends BaseService {
  protected readonly logger = new Logger(DropboxService.name);
  public readonly provider = OauthProviders.DROPBOX;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://www.dropbox.com/oauth2/authorize";
  protected readonly tokenEndpoint = "https://api.dropboxapi.com/oauth2/token";
  private readonly infoEndpoint =
    "https://api.dropboxapi.com/2/users/get_current_account";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService
  ) {
    super(prisma);
    this.clientId = configService.get("DROPBOX_ID")!;
    this.clientSecret = configService.get("DROPBOX_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/dropbox/auth/callback`,
    };
  }

  getAuthUrl() {
    const params = {
      ...this.queryParams,
      response_type: "code",
      token_access_type: "offline",
      state: "login",
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async getServiceAuthUrl(userId?: number) {
    const service = await this.prisma.service.findUnique({
      where: { name: "dropbox" },
      include: { action: true, reaction: true },
    });

    if (!service) {
      throw new Error("Service dropbox not found");
    }

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));

    const stateValue =
      typeof userId === "number" ? `service:${userId}` : "service";

    const params = {
      ...this.queryParams,
      response_type: "code",
      token_access_type: "offline",
      state: stateValue,
      ...(allScopes.length > 0 ? { scope: allScopes.join(" ") } : {}),
    };

    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async handleCallback(code: string, state: string, userId?: number) {
    try {
      this.logger.log(
        "DROPBOX: Exchanging authorization code for access token..."
      );
      const tokenResponse = await axios.post(
        this.tokenEndpoint,
        querystring.stringify({
          code,
          grant_type: "authorization_code",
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

      this.logger.log("==> Fetching Dropbox user profile...");
      const profileResponse = await axios.post(
        this.infoEndpoint,
        {},
        {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const dropboxUser = profileResponse.data;
      this.logger.log("==> User info:", dropboxUser);

      const normalizedUserData = {
        id: dropboxUser.account_id,
        name: dropboxUser.name.display_name,
        email: dropboxUser.email,
      };

      if (state === "login") {
        return await this.oauthService.createOrUpdateUser(
          OauthProviders.DROPBOX,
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
          where: { name: "dropbox" },
        });

        if (!service) {
          throw new Error('No service found with name "dropbox"');
        }

        await this.oauthService.storeServiceData(
          OauthProviders.DROPBOX,
          user.id,
          service.id,
          String(dropboxUser.account_id),
          tokenData
        );

        this.logger.log(
          `[DROPBOX] Stored service connection for user ${user.email}`
        );
      }

      return undefined;
    } catch (error) {
      this.logger.error("Dropbox OAuth Error:", {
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
