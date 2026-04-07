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
import { UnsplashService } from "../oauth/unsplash.service";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { OAuthControllerHelper } from "./oauth-controller.helper";
import { OAUTH_CONSTANTS } from "./oauth.constants";

@Controller("unsplash")
export class UnsplashController {
  private readonly logger = new Logger(UnsplashController.name);

  constructor(
    private readonly unsplashService: UnsplashService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService
  ) {}

  @Get("auth")
  async redirectToUnsplash(
    @Res() res: Response,
    @Query("AuthCallback") redirectUri?: string
  ) {
    this.logger.log(`Starting Unsplash auth flow${redirectUri ? ` with AuthCallback=${redirectUri}` : ""}`);
    const url = this.unsplashService.getAuthUrl();

    if (redirectUri) {
      OAuthControllerHelper.setAuthCallbackCookie(res, redirectUri);
    }

    return res.redirect(url);
  }

  @Get("auth/service")
  async redirectToUnsplashForService(
    @Res() res: Response,
    @Req() req: Request,
    @Query("AuthCallback") redirectUri?: string
  ) {
    this.logger.log("Starting Unsplash service connection flow");
    const decoded = OAuthControllerHelper.extractAndVerifyToken(
      req,
      this.jwtService
    );
    const userId = decoded?.id as number;
    this.logger.log(`User authenticated for service connection: userId=${userId}`);

    const url = await this.unsplashService.getServiceAuthUrl(userId);

    if (redirectUri) {
      OAuthControllerHelper.setAuthCallbackCookie(res, redirectUri);
    }

    return res.redirect(url);
  }

  @Get("auth/callback")
  async unsplashCallback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Res() res: Response,
    @Req() req: Request
  ) {
    this.logger.log("Handling Unsplash OAuth callback");
    const authCallback = OAuthControllerHelper.getAuthCallback(req);
    const isMobile = OAuthControllerHelper.isMobileRedirect(authCallback);

    if (!code) {
      this.logger.warn("No authorization code received from Unsplash");
      if (authCallback) {
        OAuthControllerHelper.clearAuthCallback(res);
        const redirectUrl = OAuthControllerHelper.buildRedirectUrl(
          authCallback,
          isMobile,
          "unsplash",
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
      this.logger.log(`Unsplash callback userId resolved: ${userId ?? "none"}`);

      const result = await this.unsplashService.handleCallback(
        code,
        state,
        userId
      );

      if (state === OAUTH_CONSTANTS.STATE_LOGIN && result) {
        this.logger.log("Unsplash login successful, setting access token cookie");
        OAuthControllerHelper.setAccessTokenCookie(res, result.accessToken);
      }

      if (authCallback) {
        this.logger.log(`AuthCallback detected; redirecting to ${authCallback}`);
        OAuthControllerHelper.clearAuthCallback(res);
        const redirectUrl = OAuthControllerHelper.buildRedirectUrl(
          authCallback,
          isMobile,
          "unsplash",
          result ?? null
        );
        return res.redirect(redirectUrl);
      }

      return res.redirect(
        `${this.configService.get("VITE_FRONTEND_URL")}/?success=true`
      );
    } catch (err) {
      const status = err.response?.status || HttpStatus.BAD_REQUEST;
      const message = err.response?.data?.error_description || err.message;
      this.logger.error(`Unsplash OAuth callback failed: ${message}`, err.stack);
      throw new HttpException(message, status);
    }
  }
}
