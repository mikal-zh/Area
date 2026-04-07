import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import * as querystring from "querystring";
import { OauthService } from "./oauth.service";
import { OauthProviders } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { BaseService } from "../base-service";
import { PrismaService } from "src/db/prisma.service";

@Injectable()
export class SpotifyService extends BaseService {
  protected readonly logger = new Logger(SpotifyService.name);
  public readonly provider = OauthProviders.SPOTIFY;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = "https://accounts.spotify.com/authorize";
  protected readonly tokenEndpoint = "https://accounts.spotify.com/api/token";
  private readonly infoEndpoint = "https://api.spotify.com/v1/me";
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService
  ) {
    super(prisma);
    this.clientId = configService.get("SPOTIFY_ID")!;
    this.clientSecret = configService.get("SPOTIFY_SECRET")!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get("VITE_BACKEND_ADDRESS")}/spotify/auth/callback`,
    };
  }

  private readonly spotifyScopes = [
    "user-read-email",
    "user-read-private",
    "user-library-read",
    "user-modify-playback-state",
    "user-read-playback-state",
  ].join(" ");

  getAuthUrl() {
    const params = {
      ...this.queryParams,
      response_type: "code",
      scope: this.spotifyScopes,
      state: "login",
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async getServiceAuthUrl(userId?: number) {
    const service = await this.prisma.service.findUnique({
      where: { name: "spotify" },
      include: {
        action: true,
        reaction: true,
      },
    });

    if (!service) {
      throw new Error(`Service spotify not found`);
    }

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));

    const defaultScopes = ["user-read-email", "user-read-private"];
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
        "SPOTIFY: Exchanging authorization code for access token..."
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
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json",
          },
        }
      );

      const tokenData = tokenResponse.data;
      this.logger.log("==> Token obtained successfully");

      this.logger.log("==> Fetching Spotify user profile...");
      const profileResponse = await axios.get(this.infoEndpoint, {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "User-Agent": "Area_web/1.0",
        },
      });

      const spotifyUser = profileResponse.data;
      this.logger.log("==> User info:", spotifyUser);

      if (!spotifyUser || !spotifyUser.id) {
        throw new Error(
          `Invalid Spotify user data received: ${JSON.stringify(spotifyUser)}`
        );
      }

      const normalizedUser = {
        id: spotifyUser.id,
        email: spotifyUser.email,
        display_name: spotifyUser.display_name,
        country: spotifyUser.country,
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
          where: { name: "spotify" },
        });
        if (!service) throw new Error(`No service found with name "spotify"`);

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
      this.logger.error("Spotify OAuth Error:", {
        message: error.message,
        stack: error.stack,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        endpoint: error.config?.url,
        fullError: JSON.stringify(error, Object.getOwnPropertyNames(error)),
      });
      throw error;
    }
  }
}
