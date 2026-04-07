import { Response, Request } from "express";
import { JwtService } from "@nestjs/jwt";
import { HttpException, HttpStatus } from "@nestjs/common";
import { OAUTH_CONSTANTS } from "./oauth.constants";
import { JwtPayload } from "../jwt-payload.interface";

export class OAuthControllerHelper {
  /**
   * Set AuthCallback cookie for OAuth flow
   */
  static setAuthCallbackCookie(
    res: Response,
    redirectUri: string
  ): void {
    res.cookie(
      OAUTH_CONSTANTS.AUTH_CALLBACK_COOKIE_NAME,
      redirectUri,
      OAUTH_CONSTANTS.DEFAULT_COOKIE_OPTIONS
    );
  }

  /**
   * Set access token cookie after successful login
   */
  static setAccessTokenCookie(res: Response, token: string): void {
    res.cookie(
      OAUTH_CONSTANTS.ACCESS_TOKEN_COOKIE_NAME,
      token,
      OAUTH_CONSTANTS.DEFAULT_COOKIE_OPTIONS
    );
  }

  /**
   * Extract and verify JWT from access-token cookie
   * Throws HttpException if token is missing or invalid
   */
  static extractAndVerifyToken(
    req: Request,
    jwtService: JwtService,
    requireAuth: boolean = true
  ): JwtPayload | null {
    const token = req.cookies?.[OAUTH_CONSTANTS.ACCESS_TOKEN_COOKIE_NAME];

    if (!token) {
      if (requireAuth) {
        throw new HttpException(
          OAUTH_CONSTANTS.ERROR_MESSAGES.NO_AUTH_TOKEN,
          HttpStatus.UNAUTHORIZED
        );
      }
      return null;
    }

    try {
      const decoded = jwtService.verify(token);
      return decoded as JwtPayload;
    } catch (err) {
      throw new HttpException(
        OAUTH_CONSTANTS.ERROR_MESSAGES.INVALID_TOKEN,
        HttpStatus.UNAUTHORIZED
      );
    }
  }

  /**
   * Get AuthCallback cookie from request
   */
  static getAuthCallback(req: Request): string | undefined {
    return req.cookies?.[OAUTH_CONSTANTS.AUTH_CALLBACK_COOKIE_NAME];
  }

  /**
   * Check if redirect is for mobile app
   */
  static isMobileRedirect(redirectUri: string | undefined): boolean {
    return redirectUri?.startsWith(OAUTH_CONSTANTS.MOBILE_REDIRECT_PREFIX) ?? false;
  }

  /**
   * Parse state to extract userId if present
   * Returns { userId, isSeviceState, extractedFromState }
   */
  static parseStateForUserId(state: string | undefined, jwtService: JwtService, req: Request): {
    userId?: number;
    isServiceState: boolean;
  } {
    if (!state?.startsWith(OAUTH_CONSTANTS.STATE_SERVICE_PREFIX)) {
      return { isServiceState: false };
    }

    const parts = state.split(":");
    if (parts.length === 2 && OAUTH_CONSTANTS.STATE_USERID_PATTERN.test(parts[1])) {
      return {
        userId: Number(parts[1]),
        isServiceState: true,
      };
    }

    // Fallback to JWT token if state doesn't contain userId
    const token = req.cookies?.[OAUTH_CONSTANTS.ACCESS_TOKEN_COOKIE_NAME];
    if (token) {
      try {
        const decoded = jwtService.verify(token);
        return {
          userId: decoded.id,
          isServiceState: true,
        };
      } catch (error) {
        throw new HttpException(
          OAUTH_CONSTANTS.ERROR_MESSAGES.INVALID_TOKEN,
          HttpStatus.UNAUTHORIZED
        );
      }
    }

    throw new HttpException(
      "User authentication required for service connection",
      HttpStatus.UNAUTHORIZED
    );
  }

  /**
   * Build redirect URL with OAuth result for mobile or web
   */
  static buildRedirectUrl(
    baseUrl: string,
    isMobile: boolean,
    provider: string,
    result: { accessToken: string; user: { id: any; email?: string } } | null,
    errorMessage?: string
  ): string {
    const params = new URLSearchParams();

    if (errorMessage) {
      params.append("error", errorMessage);
      params.append("provider", provider);
      if (isMobile) {
        params.append(
          "message",
          encodeURIComponent(errorMessage)
        );
      }
    } else {
      params.append("success", "true");
      params.append("provider", provider);
      if (isMobile && result) {
        params.append("access_token", result.accessToken);
        params.append("user_id", result.user.id);
        if (result.user.email) {
          params.append("email", encodeURIComponent(result.user.email));
        }
      }
    }

    return `${baseUrl}?${params.toString()}`;
  }

  /**
   * Clear AuthCallback cookie
   */
  static clearAuthCallback(res: Response): void {
    res.clearCookie(OAUTH_CONSTANTS.AUTH_CALLBACK_COOKIE_NAME);
  }
}
