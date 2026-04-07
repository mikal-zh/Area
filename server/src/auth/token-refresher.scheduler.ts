import { Inject, Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { PrismaService } from "../db/prisma.service";
import { BaseService } from "./base-service";
import { OauthProviders } from "@prisma/client";

@Injectable()
export class TokenRefreshScheduler {
  private readonly logger = new Logger(TokenRefreshScheduler.name);
  private providerServiceMap = {} as Record<OauthProviders, BaseService>;

  constructor(
    private readonly prisma: PrismaService,
    @Inject("SERVICES")
    private readonly services: BaseService[]
  ) {
    for (const i of services) {
      this.providerServiceMap[i.provider] = i;
      this.logger.log(`Mapped ${i.provider} for refresher`)
    }
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async handleCron() {
    this.logger.debug("Refreshing all tokens...");

    await this.refreshTokens();
  }

  private async refreshTokens() {
    const in_10_min = new Date(Date.now() + 10 * 60 * 1000);

    const oauthTokens = await this.prisma.oauthData.findMany({
      where: {
        refreshToken: { not: null },
        expiresAt: { lt: in_10_min },
      },
    });

    const serviceTokens = await this.prisma.serviceData.findMany({
      where: {
        refreshToken: { not: null },
        expiresAt: { lte: in_10_min },
      },
    });

    for (const token of oauthTokens) {
      try {
        const response = await this.providerServiceMap[token.provider].refreshToken(
          token.refreshToken!
        );

        if (!response) continue;

        this.prisma.oauthData.update({
          where: { id: token.id },
          data: {
            accessToken: response.access_token,
            refreshToken: response.refresh_token || token.refreshToken,
            expiresAt: response.expires_in
              ? new Date(Date.now() + response.expires_in * 1000)
              : null,
            tokenType: response.token_type,
            scope: response.scope || token.scope,
          },
        });
        this.logger.log(
          `Refreshed login token for user ${token.userId} (${token.provider})`
        );
      } catch (err) {
        this.logger.error(
          `Failed to refresh login token for user ${token.userId} (${token.provider})`,
          err
        );
      }
    }

    for (const token of serviceTokens) {
      try {
        const response = await this.providerServiceMap[token.provider].refreshToken(
          token.refreshToken!
        );

        if (!response) continue;

        this.prisma.serviceData.update({
          where: { id: token.id },
          data: {
            accessToken: response.access_token,
            refreshToken: response.refresh_token || token.refreshToken,
            expiresAt: response.expires_in
              ? new Date(Date.now() + response.expires_in * 1000)
              : null,
            tokenType: response.token_type,
            scope: response.scope || token.scope,
          },
        });
        this.logger.log(
          `Refreshed service token for user ${token.userId} (${token.provider})`
        );
      } catch (err) {
        this.logger.error(
          `Failed to refresh service token for user ${token.userId} (${token.provider})`,
          err
        );
      }
    }
  }

}
