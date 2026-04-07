import { Injectable, Logger } from '@nestjs/common';
import { IAction } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { TriggerType, OauthProviders } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class TwitchNewStreamAction implements IAction {
  name = 'twitch_new_stream';
  displayName = 'New Twitch Stream';
  description = 'Triggers when a user goes live on Twitch';
  serviceName = 'twitch';
  triggerType = TriggerType.CRON;
  scope = ['user:read:email', 'user:read:broadcast'];
  parameters = [];

  private readonly logger = new Logger(TwitchNewStreamAction.name);
  private readonly INTERVAL_MINUTES = 1;

  constructor(private readonly prisma: PrismaService) {}

  async check(config: Record<string, any>, userArea: any): Promise<boolean> {
    const now = new Date();
    const actionConfig = userArea.actionConfig || {};
    const lastRun = actionConfig.lastRun ? new Date(actionConfig.lastRun) : new Date(0);
    const diffMinutes = (now.getTime() - lastRun.getTime()) / 1000 / 60;

    if (diffMinutes < this.INTERVAL_MINUTES) {
      return false;
    }

    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.TWITCH },
    });
    if (!serviceData) {
      this.logger.warn(`No Twitch service connected for user ${userArea.userId}`);
      return false;
    }

    try {
      const response = await axios.get(`https://api.twitch.tv/helix/streams?user_id=${userArea.twitchUserId}`, {
        headers: {
          Authorization: `Bearer ${serviceData.accessToken}`,
          'Client-Id': process.env.TWITCH_CLIENT_ID,
        },
      });

      const latestStream = response.data.data?.[0];
      if (!latestStream)
        return false;

      if (latestStream.id === actionConfig.lastStreamId) {
        return false;
      }

      const streamStartedAt = new Date(latestStream.started_at);
      const diffStreamMinutes = (now.getTime() - streamStartedAt.getTime()) / 1000 / 60;

      if (diffStreamMinutes > 1) {
        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...actionConfig,
              lastStreamId: latestStream.id,
              lastRun: now.toISOString(),
            },
          },
        });
        return false;
      }

      await this.prisma.userArea.update({
        where: { id: userArea.id },
        data: {
          actionConfig: {
            ...actionConfig,
            lastStreamId: latestStream.id,
            lastStreamTitle: latestStream.title,
            lastStreamStartedAt: latestStream.started_at,
            lastRun: now.toISOString(),
          },
        },
      });
      this.logger.log(`New Twitch stream detected: ${latestStream.title}`);
      return true;
    } catch (err) {
      this.logger.error(`Failed to fetch Twitch streams: ${err.message}`);
      return false;
    }
  }
}
