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
import { StravaService } from "../oauth/strava.service";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { OAuthControllerHelper } from "./oauth-controller.helper";
import { OAUTH_CONSTANTS } from "./oauth.constants";

@Controller("strava")
export class StravaController {
  private readonly logger = new Logger(StravaController.name);

  constructor(
    private readonly stravaService: StravaService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService
  ) {}

  @Get("auth")
  async redirectToStrava(
    @Res() res: Response,
    @Query("AuthCallback") redirectUri?: string
  ) {
    this.logger.log(`Starting Strava auth flow${redirectUri ? ` with AuthCallback=${redirectUri}` : ""}`);
    const url = this.stravaService.getAuthUrl();

    if (redirectUri) {
      OAuthControllerHelper.setAuthCallbackCookie(res, redirectUri);
    }

    return res.redirect(url);
  }

  @Get("auth/service")
  async redirectToStravaService(
    @Res() res: Response,
    @Req() req: Request,
    @Query("AuthCallback") redirectUri?: string
  ) {
    this.logger.log("Starting Strava service connection flow");
    const decoded = OAuthControllerHelper.extractAndVerifyToken(
      req,
      this.jwtService
    );
    const userId = decoded?.id as number;
    this.logger.log(`User authenticated for service connection: userId=${userId}`);

    const url = await this.stravaService.getServiceAuthUrl(userId);

    if (redirectUri) {
      OAuthControllerHelper.setAuthCallbackCookie(res, redirectUri);
    }

    return res.redirect(url);
  }

  @Get("auth/callback")
  async stravaCallback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Res() res: Response,
    @Req() req: Request
  ) {
    this.logger.log("Handling Strava OAuth callback");
    const authCallback = OAuthControllerHelper.getAuthCallback(req);
    const isMobile = OAuthControllerHelper.isMobileRedirect(authCallback);

    if (!code) {
      this.logger.warn("No authorization code received from Strava");
      if (authCallback) {
        OAuthControllerHelper.clearAuthCallback(res);
        const redirectUrl = OAuthControllerHelper.buildRedirectUrl(
          authCallback,
          isMobile,
          "strava",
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
      this.logger.log(`Strava callback userId resolved: ${userId ?? "none"}`);

      const result = await this.stravaService.handleCallback(
        code,
        state,
        userId
      );
      if (!result) {
        return res.redirect(
          `${this.configService.get("VITE_FRONTEND_URL")}/?success=true`
        );
      }

      if (state === OAUTH_CONSTANTS.STATE_LOGIN) {
        this.logger.log("Strava login successful, setting access token cookie");
        OAuthControllerHelper.setAccessTokenCookie(res, result.accessToken);
      }

      if (authCallback) {
        OAuthControllerHelper.clearAuthCallback(res);
        const redirectUrl = OAuthControllerHelper.buildRedirectUrl(
          authCallback,
          isMobile,
          "strava",
          result
        );
        this.logger.log(`AuthCallback detected; redirecting to ${authCallback}`);
        return res.redirect(redirectUrl);
      }

      return res.redirect(
        `${this.configService.get("VITE_FRONTEND_URL")}/?success=true`
      );
    } catch (err) {
      const status = err.response?.status || HttpStatus.BAD_REQUEST;
      const message = err.response?.data?.error_description || err.message;
      this.logger.error(`Strava OAuth callback failed: ${message}`, err.stack);
      throw new HttpException(message, status);
    }
  }
}
