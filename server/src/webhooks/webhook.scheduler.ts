import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { PrismaService } from "src/db/prisma.service";
import { Webhook } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { WebhookRouter } from "./webhook.router";

@Injectable()
export class WebhookScheduler {
  private readonly logger = new Logger(WebhookScheduler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly webhookRouter: WebhookRouter
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async refreshWebhooks() {
    this.logger.log("Checking for webhooks to refresh...");

    const managers = this.webhookRouter.getManagers();

    if (!managers) {
      this.logger.debug("No webhooks mangager found");
    }

    for (const manager of Object.values(managers!)) {
      this.logger.debug(`Refreshing ${manager.serviceName} webhooks`);
      await manager.refreshAllWebhooks()
      this.logger.debug(`Finished refreshing ${manager.serviceName} webhooks`);
    }
    this.logger.log("Refreshed all webhooks");
  }
}
