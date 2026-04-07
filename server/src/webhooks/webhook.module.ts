// src/webhooks/webhook.module.ts
import { Module, forwardRef } from "@nestjs/common";
import { WebhookController } from "./webhook.controller";
import { WebhookRouter } from "./webhook.router";
import { BaseWebhookManager } from "./base-webhook.manager";
import { AreaModule } from "src/area/area.module";
import { PrismaModule } from "src/db/prisma.module";
import { ScheduleModule } from "@nestjs/schedule";
import { WebhookScheduler } from "./webhook.scheduler";

import { GDriveWebhookManager } from "./managers/gdrive-webhook.manager";
import { GoogleWebhookManager } from "./managers/google-webhook.manager";

@Module({
  imports: [forwardRef(() => AreaModule), PrismaModule, ScheduleModule.forRoot()],
  controllers: [WebhookController],
  providers: [
    GDriveWebhookManager,
    GoogleWebhookManager,
    {
      provide: "WEBHOOK_MANAGERS",
      useFactory: (...managers: BaseWebhookManager[]) => managers,
      inject: [GDriveWebhookManager, GoogleWebhookManager],
    },
    WebhookRouter,
    WebhookScheduler,
  ],
  exports: [WebhookRouter, GoogleWebhookManager],
})
export class WebhookModule {}
