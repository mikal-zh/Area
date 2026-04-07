// src/webhooks/webhook.controller.ts
import { Controller, Post, Param, Body, Headers, Logger } from "@nestjs/common";
import { WebhookRouter } from "./webhook.router";

@Controller("webhooks")
export class WebhookController {
  private readonly logger = new Logger(WebhookController.name);

  constructor(private readonly webhookRouter: WebhookRouter) {}

  @Post(":service")
  async handleWebhook(
    @Param("service") service: string,
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    this.logger.log(`📩 Webhook received from ${service}`);
    await this.webhookRouter.handleIncomingWebhook(service, payload, headers);
  }
}
