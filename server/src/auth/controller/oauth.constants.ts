import { CookieOptions } from "express";

const isProduction = process.env.NODE_ENV === "production";

export const OAUTH_CONSTANTS = {
  // Cookie configuration
  AUTH_CALLBACK_COOKIE_NAME: "AuthCallback",
  ACCESS_TOKEN_COOKIE_NAME: "access-token",

  // Cookie options
  DEFAULT_COOKIE_OPTIONS: {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: 60 * 60 * 1000, // 1 hour
  } as CookieOptions,

  // State values
  STATE_LOGIN: "login",
  STATE_SERVICE_PREFIX: "service",

  // Mobile redirect prefix
  MOBILE_REDIRECT_PREFIX: "area://",

  // Regex patterns
  STATE_USERID_PATTERN: /^\d+$/,

  // Error messages
  ERROR_MESSAGES: {
    NO_EMAIL: "Email is required for OAuth authentication",
    NO_AUTH_TOKEN: "Authentication required. Please log in first.",
    INVALID_TOKEN: "Invalid or expired access token. Please log in again.",
    NO_AUTH_CODE: "No authorization code received from OAuth provider",
    SERVICE_NOT_FOUND: (serviceName: string) =>
      `Service ${serviceName} not found`,
  },
};
