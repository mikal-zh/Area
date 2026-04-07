import { Injectable, Logger } from "@nestjs/common";
import {
  BaseWebhookManager,
  WebhookRegistration,
} from "../base-webhook.manager";
import { AreaService } from "src/area/area.service";
import { PrismaService } from "src/db/prisma.service";
import { OauthProviders, TriggerType } from "@prisma/client";
import axios from "axios";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class GDriveWebhookManager extends BaseWebhookManager {
  readonly serviceName = "google";
  readonly provider = OauthProviders.GOOGLE;
  protected readonly logger = new Logger(GDriveWebhookManager.name);

  constructor(
    private readonly areaService: AreaService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService
  ) {
    super(prisma);
  }

  async registerWebhook(
    userAreaId: number,
    registration?: WebhookRegistration
  ): Promise<void> {
    const { event, metadata } = registration ?? {};

    const userArea = await this.prisma.userArea.findFirst({
      where: { id: userAreaId },
    });
    if (!userArea) throw new Error("User area doesn't exist");

    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.GOOGLE },
    });
    if (!serviceData) throw new Error("User not connected to Google");

    const accessToken = serviceData.accessToken;

    const apiUrl = metadata?.fileId
      ? `https://www.googleapis.com/drive/v3/files/${metadata.fileId}/watch`
      : `https://www.googleapis.com/drive/v3/files/watch`;

    const body = {
      id: `channel-${Date.now()}`,
      type: "web_hook",
      address: `${this.configService.get("VITE_BACKEND_ADDRESS")}/webhooks/${this.serviceName}`,
      expiration: metadata?.ttl ? Date.now() + metadata.ttl * 1000 : undefined,
    };

    try {
      const response = await axios.post(apiUrl, body, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const { id: channelId, resourceId, expiration } = response.data;

      await this.prisma.webhook.upsert({
        where: { userAreaId },
        update: { webhookId: channelId, resourceId, expiresAt: expiration },
        create: {
          provider: OauthProviders.GOOGLE,
          serviceName: this.serviceName,
          webhookId: channelId,
          userAreaId,
          resourceId,
          expiresAt: expiration,
          event: event,
          metadata: metadata,
        },
      });

      this.logger.log(
        `Registered GDrive webhook ${channelId} for user ${userArea.userId}`
      );
    } catch (err) {
      this.logger.error("Failed to register Drive webhook", err);
      throw err;
    }
  }

  async handleWebhookEvent(payload: any, headers?: Record<string, string>) {
    const channelId = headers?.["x-goog-channel-id"];
    if (!channelId) return this.logger.warn("Missing channel ID");

    const webhook = await this.prisma.webhook.findUnique({
      where: {
        provider_webhookId: {
          provider: OauthProviders.GOOGLE,
          webhookId: channelId,
        },
      },
      include: {
        userArea: {
          include: {
            action: { include: { service: true } },
            reactions: {
              include: { reaction: { include: { service: true } } },
              orderBy: { order: 'asc' },
            },
            user: true,
          },
        },
      },
    });

    if (!webhook) {
      this.logger.warn(`Unknown Drive webhook channelId: ${channelId}`);
      return;
    }

    const userArea = webhook.userArea;
    if (userArea.action.triggerType !== TriggerType.WEBHOOK) return;

    // Execute all reactions in order
    for (const userAreaReaction of userArea.reactions) {
      const reactionInstance =
        this.areaService.get_reactions_dict()[userAreaReaction.reaction.name];
      if (reactionInstance) {
        await reactionInstance.execute(userAreaReaction.reactionConfig, userArea);
      }
    }
  }
}
