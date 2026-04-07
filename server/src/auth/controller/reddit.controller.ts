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
import { RedditService } from "../oauth/reddit.service";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { OAuthControllerHelper } from "./oauth-controller.helper";
import { OAUTH_CONSTANTS } from "./oauth.constants";

@Controller("reddit")
export class RedditController {
  private readonly logger = new Logger(RedditController.name);

  constructor(
    private readonly redditService: RedditService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService
  ) {}

  @Get("auth")
  async redirectToReddit(
    @Res() res: Response,
    @Query("AuthCallback") redirectUri?: string
  ) {
    this.logger.log(`Starting Reddit auth flow${redirectUri ? ` with AuthCallback=${redirectUri}` : ""}`);
    const url = this.redditService.getAuthUrl();

    if (redirectUri) {
      OAuthControllerHelper.setAuthCallbackCookie(res, redirectUri);
    }

    return res.redirect(url);
  }

  @Get("auth/service")
  async redirectToRedditService(
    @Res() res: Response,
    @Req() req: Request,
    @Query("AuthCallback") redirectUri?: string
  ) {
    this.logger.log("Starting Reddit service connection flow");
    const decoded = OAuthControllerHelper.extractAndVerifyToken(
      req,
      this.jwtService
    );
    const userId = decoded?.id as number;
    this.logger.log(`User authenticated for service connection: userId=${userId}`);

    const url = await this.redditService.getServiceAuthUrl(userId);

    if (redirectUri) {
      OAuthControllerHelper.setAuthCallbackCookie(res, redirectUri);
    }

    return res.redirect(url);
  }

  @Get("auth/callback")
  async redditCallback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Res() res: Response,
    @Req() req: Request
  ) {
    this.logger.log("Handling Reddit OAuth callback");
    const authCallback = OAuthControllerHelper.getAuthCallback(req);
    const isMobile = OAuthControllerHelper.isMobileRedirect(authCallback);

    if (!code) {
      this.logger.warn("No authorization code received from Reddit");
      if (authCallback) {
        OAuthControllerHelper.clearAuthCallback(res);
        const redirectUrl = OAuthControllerHelper.buildRedirectUrl(
          authCallback,
          isMobile,
          "reddit",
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
      this.logger.log(`Reddit callback userId resolved: ${userId ?? "none"}`);

      const result = await this.redditService.handleCallback(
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
        this.logger.log("Reddit login successful, setting access token cookie");
        OAuthControllerHelper.setAccessTokenCookie(res, result.accessToken);
      }

      if (authCallback) {
        OAuthControllerHelper.clearAuthCallback(res);
        const redirectUrl = OAuthControllerHelper.buildRedirectUrl(
          authCallback,
          isMobile,
          "reddit",
          result
        );
        this.logger.log(`AuthCallback detected; redirecting to ${authCallback}`);
        return res.redirect(redirectUrl);
      }

      return res.redirect(
        `${this.configService.get("VITE_FRONTEND_URL")}/?success=true`
      );
    } catch (err) {
      if (authCallback && isMobile) {
        OAuthControllerHelper.clearAuthCallback(res);
        const mobileErrorUrl = OAuthControllerHelper.buildRedirectUrl(
          authCallback,
          isMobile,
          "reddit",
          null,
          err.message
        );
        this.logger.error(`Reddit OAuth failed (mobile): ${err.message}`, err.stack);
        return res.redirect(mobileErrorUrl);
      }

      const status = err.response?.status || HttpStatus.BAD_REQUEST;
      const message = err.response?.data?.error_description || err.message;
      this.logger.error(`Reddit OAuth callback failed: ${message}`, err.stack);
      throw new HttpException(message, status);
    }
  }
}
