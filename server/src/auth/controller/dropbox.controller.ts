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
import { DropboxService } from "../oauth/dropbox.service";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { OAuthControllerHelper } from "./oauth-controller.helper";
import { OAUTH_CONSTANTS } from "./oauth.constants";

@Controller("dropbox")
export class DropboxController {
  private readonly logger = new Logger(DropboxController.name);

  constructor(
    private readonly dropboxService: DropboxService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService
  ) {}

  @Get("auth")
  async redirectToDropbox(
    @Res() res: Response,
    @Query("AuthCallback") redirectUri?: string
  ) {
    this.logger.log(`Starting Dropbox auth flow${redirectUri ? ` with AuthCallback=${redirectUri}` : ""}`);
    const url = this.dropboxService.getAuthUrl();

    if (redirectUri) {
      OAuthControllerHelper.setAuthCallbackCookie(res, redirectUri);
    }

    return res.redirect(url);
  }

  @Get("auth/service")
  async redirectToDropboxForService(
    @Res() res: Response,
    @Req() req: Request,
    @Query("AuthCallback") redirectUri?: string
  ) {
    this.logger.log("Starting Dropbox service connection flow");
    const decoded = OAuthControllerHelper.extractAndVerifyToken(
      req,
      this.jwtService
    );
    const userId = decoded?.id as number;

    const url = await this.dropboxService.getServiceAuthUrl(userId);

    if (redirectUri) {
      OAuthControllerHelper.setAuthCallbackCookie(res, redirectUri);
    }

    return res.redirect(url);
  }

  @Get("auth/callback")
  async dropboxCallback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Res() res: Response,
    @Req() req: Request
  ) {
    this.logger.log("Handling Dropbox OAuth callback");
    const authCallback = OAuthControllerHelper.getAuthCallback(req);
    const isMobile = OAuthControllerHelper.isMobileRedirect(authCallback);

    if (!code) {
      this.logger.warn("No authorization code received from Dropbox");
      if (authCallback) {
        OAuthControllerHelper.clearAuthCallback(res);
        const redirectUrl = OAuthControllerHelper.buildRedirectUrl(
          authCallback,
          isMobile,
          "dropbox",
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

      const result = await this.dropboxService.handleCallback(code, state, userId);

      if (state === OAUTH_CONSTANTS.STATE_LOGIN && result) {
        this.logger.log("Dropbox login successful, setting access token cookie");
        OAuthControllerHelper.setAccessTokenCookie(res, result.accessToken);
      }

      if (authCallback) {
        this.logger.log(`AuthCallback detected; redirecting to ${authCallback}`);
        OAuthControllerHelper.clearAuthCallback(res);
        const redirectUrl = OAuthControllerHelper.buildRedirectUrl(
          authCallback,
          isMobile,
          "dropbox",
          result ?? null
        );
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
          "dropbox",
          null,
          err.message
        );
        return res.redirect(mobileErrorUrl);
      }

      const status = err.response?.status || HttpStatus.BAD_REQUEST;
      const message = err.response?.data?.error_description || err.message;
      this.logger.error(`Dropbox OAuth callback failed: ${message}`, err.stack);
      throw new HttpException(message, status);
    }
  }
}
