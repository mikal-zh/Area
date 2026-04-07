import { Injectable, Logger, Inject } from '@nestjs/common';
import { BaseWebhookManager } from './base-webhook.manager';

@Injectable()
export class WebhookRouter {
  private readonly logger = new Logger(WebhookRouter.name);
  private readonly managers: Record<string, BaseWebhookManager> = {};

  constructor(
    @Inject('WEBHOOK_MANAGERS')
    private readonly webhookManagers: BaseWebhookManager[],
  ) {
    for (const manager of webhookManagers) {
      this.managers[manager.serviceName.toLowerCase()] = manager;
    }
  }

  getManager(serviceName: string): BaseWebhookManager | null {
    return this.managers[serviceName.toLowerCase()] || null;
  }

  getManagers(): Record<string, BaseWebhookManager> | null {
    return this.managers || null;
  }

  async handleIncomingWebhook(serviceName: string, payload: any, headers?: any) {
    const manager = this.getManager(serviceName);
    if (!manager) {
      this.logger.warn(`No manager found for service ${serviceName}`);
      return;
    }
    await manager.handleWebhookEvent(payload, headers);
  }
}
