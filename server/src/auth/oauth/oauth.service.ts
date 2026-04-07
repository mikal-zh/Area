import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../db/prisma.service";
import { OauthProviders } from "@prisma/client";
import { JwtService } from "@nestjs/jwt";

@Injectable()
export class OauthService {
  private readonly logger = new Logger(OauthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async createOrUpdateUser(
    provider: OauthProviders,
    userData: any,
    tokenData: {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
      token_type: string;
      scope?: string;
    }
  ) {
    if (!userData.email) {
      throw new Error(
        `Email is required for OAuth authentication. Provider: ${provider}`
      );
    }

    let user = await this.prisma.user.findUnique({
      where: { email: userData.email },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email: userData.email,
        },
      });
    }

    const existingOauth = await this.prisma.oauthData.findFirst({
      where: { provider, userId: user.id },
    });

    const oauthFields = {
      provider,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      scope: tokenData.scope
        ? Array.isArray(tokenData.scope)
          ? tokenData.scope
          : typeof tokenData.scope === "string"
            ? tokenData.scope.split(" ")
            : []
        : [],
      expiresAt: tokenData.expires_in
        ? new Date(Date.now() + tokenData.expires_in * 1000)
        : null,
      tokenType: tokenData.token_type,
      userId: user.id,
    };

    if (existingOauth) {
      await this.prisma.oauthData.update({
        where: { id: existingOauth.id },
        data: oauthFields,
      });
    } else {
      await this.prisma.oauthData.create({ data: oauthFields });
    }

    this.logger.log(`[${provider}] OAuth data stored for ${user.email}`);

    await this.autoConnectToService(provider, user.id, userData, tokenData);

    const payload = {
      id: user.id,
      email: user.email,
      iat: Math.floor(Date.now() / 1000),
    };
    const accessToken = this.jwtService.sign(payload, {
      expiresIn: "1h",
    });
    return { user, accessToken };
  }

  async storeServiceData(
    provider: OauthProviders,
    userId: number,
    serviceId: number,
    providerUserId: string,
    tokenData: {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
      token_type: string;
      scope?: string | string[];
    }
  ) {
    try {
      const expiresAt = tokenData.expires_in
        ? new Date(Date.now() + tokenData.expires_in * 1000)
        : null;

      const scopes =
        typeof tokenData.scope === "string"
          ? tokenData.scope.split(" ")
          : Array.isArray(tokenData.scope)
            ? tokenData.scope
            : [];

      await this.prisma.serviceData.upsert({
        where: {
          userId_provider: {
            userId,
            provider,
          },
        },
        update: {
          providerUserId,
          accessToken: tokenData.access_token,
          refreshToken: tokenData.refresh_token,
          scope: scopes,
          expiresAt,
          tokenType: tokenData.token_type,
        },
        create: {
          provider,
          providerUserId,
          accessToken: tokenData.access_token,
          refreshToken: tokenData.refresh_token,
          scope: scopes,
          expiresAt,
          tokenType: tokenData.token_type,
          userId,
          serviceId,
        },
      });

      this.logger.log(
        `[${provider}] Service connection stored/updated for user ${userId} (providerUserId=${providerUserId})`
      );
    } catch (error) {
      this.logger.error(
        `[${provider}] Failed to store service data for user ${userId}: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }

  private async autoConnectToService(
    provider: OauthProviders,
    userId: number,
    userData: any,
    tokenData: {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
      token_type: string;
      scope?: string;
    }
  ) {
    try {
      const serviceNameMap = {
        [OauthProviders.GOOGLE]: 'google',
        [OauthProviders.GITHUB]: 'github',
        [OauthProviders.DISCORD]: 'discord',
        [OauthProviders.TWITCH]: 'twitch',
      };

      const serviceName = serviceNameMap[provider];
      if (!serviceName) {
        this.logger.log(`[${provider}] No service mapping found, skipping auto-connect`);
        return;
      }

      let service = await this.prisma.service.findUnique({
        where: { name: serviceName },
      });

      if (!service) {
        service = await this.prisma.service.create({
          data: { name: serviceName },
        });
        this.logger.log(`[${provider}] Created service: ${serviceName}`);
      }

      const existingServiceData = await this.prisma.serviceData.findFirst({
        where: {
          userId,
          serviceId: service.id,
          provider,
        },
      });

      if (existingServiceData) {
        await this.prisma.serviceData.update({
          where: { id: existingServiceData.id },
          data: {
            accessToken: tokenData.access_token,
            refreshToken: tokenData.refresh_token,
            scope: typeof tokenData.scope === "string"
              ? tokenData.scope.split(" ")
              : Array.isArray(tokenData.scope)
                ? tokenData.scope
                : [],
            expiresAt: tokenData.expires_in
              ? new Date(Date.now() + tokenData.expires_in * 1000)
              : null,
            tokenType: tokenData.token_type,
            providerUserId: String(userData.sub || userData.id || userData.login || userData.username || userData.email),
          },
        });
        this.logger.log(`[${provider}] Updated service connection for user ${userId} to ${serviceName}`);
      } else {
        await this.prisma.serviceData.create({
          data: {
            provider,
            providerUserId: String(userData.sub || userData.id || userData.login || userData.username || userData.email),
            accessToken: tokenData.access_token,
            refreshToken: tokenData.refresh_token,
            scope: typeof tokenData.scope === "string"
              ? tokenData.scope.split(" ")
              : Array.isArray(tokenData.scope)
                ? tokenData.scope
                : [],
            expiresAt: tokenData.expires_in
              ? new Date(Date.now() + tokenData.expires_in * 1000)
              : null,
            tokenType: tokenData.token_type,
            userId,
            serviceId: service.id,
          },
        });
        this.logger.log(`[${provider}] Auto-connected user ${userId} to service ${serviceName}`);
      }
    } catch (error) {
      this.logger.error(
        `[${provider}] Failed to auto-connect user ${userId} to service: ${error.message}`,
        error.stack
      );
    }
  }
}
