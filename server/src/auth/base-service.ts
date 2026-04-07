import { Logger } from "@nestjs/common";
import { OauthProviders } from "@prisma/client";
import axios from "axios";
import { PrismaService } from "src/db/prisma.service";

export abstract class BaseService {
  protected abstract readonly logger: Logger;
  public abstract readonly provider: OauthProviders;
  protected abstract readonly tokenEndpoint: string;
  protected abstract readonly clientId: string;
  protected abstract readonly clientSecret: string;

  constructor(protected readonly prisma: PrismaService) {}

  async refreshToken(refreshToken: string): Promise<{
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    token_type: string;
    scope?: string[];
  } | null> {
    try {
      const response = await axios.post(this.tokenEndpoint, {
        data: {
          client_id: this.clientId,
          client_secret: this.clientSecret,
          grant_type: "refresh_token",
          refresh_token: refreshToken,
        },
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });

      return response.data;

    } catch (error) {
      this.logger.error(`[${this.provider}] Failed to refresh token`, error);
      return null;
    }
  }
}
