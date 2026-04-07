import { Injectable, Logger } from '@nestjs/common';
import { IAction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, TriggerType } from '@prisma/client';
import axios from 'axios';

/**
 * YouTube New Subscription Action
 *
 * Checks if a new subscription has been added by the user on YouTube.
 */
@Injectable()
export class YoutubeNewSubscriptionAction implements IAction {
  name = 'youtube_new_subscription';
  displayName = 'New Subscription';
  description = 'Triggers when you subscribe to a new YouTube channel';
  serviceName = 'google';
  triggerType = TriggerType.CRON;
  scope = ['https://www.googleapis.com/auth/youtube.readonly'];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(YoutubeNewSubscriptionAction.name);
  private readonly INTERVAL_MINUTES = 1;

  constructor(private readonly prisma: PrismaService) {}

  async check(_: Record<string, any>, userArea: any): Promise<boolean> {
    const now = new Date();
    const config = userArea.actionConfig || {};
    const lastRun = config.lastRun ? new Date(config.lastRun) : new Date(0);
    const diffMinutes = (now.getTime() - lastRun.getTime()) / 1000 / 60;

    if (diffMinutes < this.INTERVAL_MINUTES) {
      return false;
    }

    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.GOOGLE },
    });

    if (!serviceData) {
      this.logger.warn(`No Google service connected for user ${userArea.userId}`);
      return false;
    }

    if (!serviceData.scope.includes('https://www.googleapis.com/auth/youtube.readonly')) {
      this.logger.error(`YouTube read scope not available for user ${userArea.userId}`);
      return false;
    }

    try {
      const response = await axios.get(
        'https://www.googleapis.com/youtube/v3/subscriptions',
        {
          params: {
            part: 'snippet,contentDetails',
            mine: true,
            maxResults: 1,
            order: 'relevance',
          },
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
          },
        }
      );

      const subscriptions = response.data.items;
      if (!subscriptions || subscriptions.length === 0) {
        return false;
      }

      const latestSub = subscriptions[0];
      const latestSubId = latestSub.id;

      if (latestSubId === config.lastSubscriptionId) {
        return false;
      }

      const publishedAt = new Date(latestSub.snippet.publishedAt);
      const diffSubMinutes = (now.getTime() - publishedAt.getTime()) / 1000 / 60;

      if (diffSubMinutes > 1) {
        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...config,
              lastSubscriptionId: latestSubId,
              lastRun: now.toISOString(),
            },
          },
        });
        return false;
      }

      const channelInfo = latestSub.snippet.resourceId;
      this.logger.log(`New subscription detected: ${latestSub.snippet.title}`);

      await this.prisma.userArea.update({
        where: { id: userArea.id },
        data: {
          actionConfig: {
            lastSubscriptionId: latestSubId,
            lastSubscribedChannelId: channelInfo.channelId,
            lastSubscribedChannelTitle: latestSub.snippet.title,
            lastSubscribedChannelDescription: latestSub.snippet.description?.substring(0, 200),
            lastSubscribedChannelThumbnail: latestSub.snippet.thumbnails?.high?.url || latestSub.snippet.thumbnails?.default?.url,
            lastSubscribedAt: latestSub.snippet.publishedAt,
            lastRun: now.toISOString(),
          },
        },
      });

      return true;
    } catch (error: any) {
      this.logger.error(`Failed to check YouTube subscriptions: ${error.message}`, error.response?.data);
      return false;
    }
  }
}
