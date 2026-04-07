import {
  Controller,
  Get,
  Query,
  Res,
  Req,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Response, Request } from "express";
import { TwitchService } from "../oauth/twitch.service";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { OAuthControllerHelper } from "./oauth-controller.helper";
import { OAUTH_CONSTANTS } from "./oauth.constants";

@Controller("twitch")
export class TwitchController {
  private readonly logger = new Logger(TwitchController.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly twitchService: TwitchService,
    private readonly jwtService: JwtService
  ) {}

  @Get("auth")
  async redirectToTwitch(
    @Res() res: Response,
    @Query("AuthCallback") redirectUri?: string
  ) {
    this.logger.log(`Starting Twitch auth flow${redirectUri ? ` with AuthCallback=${redirectUri}` : ""}`);
    const url = await this.twitchService.getAuthUrl();
    if (redirectUri) {
      OAuthControllerHelper.setAuthCallbackCookie(res, redirectUri);
    }
    return res.redirect(url);
  }

  @Get("auth/service")
  async redirectToTwitchService(
    @Res() res: Response,
    @Req() req: Request,
    @Query("AuthCallback") redirectUri?: string
  ) {
    this.logger.log("Starting Twitch service connection flow");
    const decoded = OAuthControllerHelper.extractAndVerifyToken(
      req,
      this.jwtService
    );
    const userId = decoded?.id as number;
    this.logger.log(`User authenticated for service connection: userId=${userId}`);

    const url = await this.twitchService.getServiceAuthUrl(userId);
    if (redirectUri) {
      OAuthControllerHelper.setAuthCallbackCookie(res, redirectUri);
    }

    return res.redirect(url);
  }

  @Get("auth/callback")
  async twitchCallback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Res() res: Response,
    @Req() req: Request,
  ) {
    this.logger.log("Handling Twitch OAuth callback");
    const authCallback = OAuthControllerHelper.getAuthCallback(req);
    const isMobile = OAuthControllerHelper.isMobileRedirect(authCallback);

    if (!code) {
      this.logger.warn("No authorization code received from Twitch");
      if (authCallback) {
        OAuthControllerHelper.clearAuthCallback(res);
        const redirectUrl = OAuthControllerHelper.buildRedirectUrl(
          authCallback,
          isMobile,
          "twitch",
          null,
          "no_code"
        );
        return res.redirect(redirectUrl);
      }
      return res.redirect(
        `${this.configService.get("VITE_FRONTEND_URL")}/login?error=no_code`
      );
    }

    try {
      const { userId } = OAuthControllerHelper.parseStateForUserId(
        state,
        this.jwtService,
        req
      );
      this.logger.log(`Twitch callback userId resolved: ${userId ?? "none"}`);

      const result = await this.twitchService.handleCallback(
        code,
        state,
        userId
      );

      if (!result) {
        this.logger.warn("Twitch handleCallback returned no result; redirecting to home with success");
        return res.redirect(
          `${this.configService.get("VITE_FRONTEND_URL")}/?success=true`
        );
      }

      if (state === OAUTH_CONSTANTS.STATE_LOGIN) {
        this.logger.log("Twitch login successful, setting access token cookie");
        OAuthControllerHelper.setAccessTokenCookie(res, result.accessToken);
      }

      if (authCallback) {
        this.logger.log(`AuthCallback detected; redirecting to ${authCallback}`);
        OAuthControllerHelper.clearAuthCallback(res);
        const redirectUrl = OAuthControllerHelper.buildRedirectUrl(
          authCallback,
          isMobile,
          "twitch",
          result
        );
        return res.redirect(redirectUrl);
      }

      return res.redirect(
        `${this.configService.get("VITE_FRONTEND_URL")}/?success=true`
      );
    } catch (err) {
      const status = err.response?.status || HttpStatus.BAD_REQUEST;
      const message = err.response?.data?.error_description || err.message;
      this.logger.error(`Twitch OAuth callback failed: ${message}`, err.stack);
      throw new HttpException(message, status);
    }
  }
}
