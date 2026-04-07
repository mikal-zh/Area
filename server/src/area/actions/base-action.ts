import { ConfigService } from "@nestjs/config";
import {
  BaseWebhookManager,
  WebhookRegistration,
} from "../../webhooks/base-webhook.manager";
import { IAction } from "../interfaces";
import { TriggerType, UserArea } from "@prisma/client";

export abstract class BaseAction implements IAction {
  abstract name: string;
  abstract description: string;
  abstract displayName: string;
  abstract parameters: any[];
  abstract scope: string[];
  abstract serviceName: string;
  abstract triggerType: TriggerType;

  constructor(
    protected readonly webhookManager?: BaseWebhookManager
  ) {}

  abstract check(
    config: any,
    userArea: UserArea,
  ): Promise<boolean>;

  protected async registerWebhookForUser(
    userId: number,
    event: string,
    metadata?: any
  ) {
    if (!this.webhookManager) {
      throw new Error(`No webhook manager provided for ${this.serviceName}`);
    }
    const registration: WebhookRegistration = { event, metadata };
    await this.webhookManager.registerWebhook(userId, registration);
  }
}
