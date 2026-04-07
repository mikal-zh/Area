import { Logger } from "@nestjs/common";
import { OauthProviders } from "@prisma/client";
import { PrismaService } from "src/db/prisma.service";

export interface WebhookRegistration {
  event?: string;
  metadata?: Record<string, any>;
}

export abstract class BaseWebhookManager {
  protected abstract logger: Logger;
  abstract readonly serviceName: string;
  abstract readonly provider: OauthProviders;

  constructor(protected readonly prisma: PrismaService) {}

  abstract registerWebhook(
    userAreaId: number,
    registration?: WebhookRegistration
  ): Promise<void>;

  abstract handleWebhookEvent(
    payload: any,
    headers?: Record<string, string>
  ): Promise<void>;

  async refreshAllWebhooks() {
    // Get all webhooks for this service
    const soon = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    const webhooksToRefresh = await this.prisma.webhook.findMany({
      where: {
        serviceName: this.serviceName,
        expiresAt: { lte: soon },
      },
      include: {
        userArea: {
          include: {
            action: { include: { service: true } },
            reactions: {
              include: { reaction: { include: { service: true } } },
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    for (const webhook of webhooksToRefresh) {
      const registration = {
        event: webhook.event || undefined,
        metadata: {
          ...(webhook.metadata as Record<string, any>),
        },
      };
      try {
        await this.registerWebhook(webhook.userAreaId, registration);
        this.logger.log(`Refreshed webhook ${webhook.id}`);
      } catch (err) {
        this.logger.error(
          `Failed to refresh webhook ${webhook.id}: ${err.message}`
        );
      }
    }
  }
}
