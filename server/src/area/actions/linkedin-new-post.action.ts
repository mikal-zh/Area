import { Injectable, Logger } from '@nestjs/common';
import { IAction } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { TriggerType, OauthProviders } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class LinkedinNewPostAction implements IAction {
  name = 'linkedin_new_post';
  displayName = 'New LinkedIn Post';
  description = 'Triggers when a user publishes a new LinkedIn post';
  serviceName = 'linkedin';
  triggerType = TriggerType.CRON;
  scope = ['w_member_social'];
  parameters = [];

  private readonly logger = new Logger(LinkedinNewPostAction.name);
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
      where: { userId: userArea.userId, provider: OauthProviders.LINKEDIN },
    });
    if (!serviceData) {
      this.logger.warn(`No LinkedIn service connected for user ${userArea.userId}`);
      return false;
    }

    try {
      const response = await axios.get(
        `https://api.linkedin.com/v2/ugcPosts?q=authors&authors=List(urn:li:person:${userArea.userId})&sortBy=LAST_MODIFIED`,
        { headers: { Authorization: `Bearer ${serviceData.accessToken}` } }
      );

      const latestPost = response.data.elements?.[0];
      if (!latestPost)
        return false;

      if (latestPost.id === actionConfig.lastPostId) {
        return false;
      }

      const postCreatedAt = new Date(latestPost.created?.time || latestPost.lastModified?.time);
      const diffPostMinutes = (now.getTime() - postCreatedAt.getTime()) / 1000 / 60;

      if (diffPostMinutes > 1) {
        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...actionConfig,
              lastPostId: latestPost.id,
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
            lastPostId: latestPost.id,
            lastPostText: latestPost.specificContent?.['com.linkedin.ugc.ShareContent']?.shareCommentary?.text,
            lastRun: now.toISOString(),
          },
        },
      });
      this.logger.log(`New LinkedIn post detected: ${latestPost.id}`);
      return true;
    } catch (err) {
      this.logger.error(`Failed to fetch LinkedIn posts: ${err.message}`);
      return false;
    }
  }
}
