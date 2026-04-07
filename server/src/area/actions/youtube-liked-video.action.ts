import { Injectable, Logger } from '@nestjs/common';
import { IAction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, TriggerType } from '@prisma/client';
import axios from 'axios';

/**
 * YouTube Liked Video Action
 *
 * Checks if a new video has been liked by the user on YouTube.
 */
@Injectable()
export class YoutubeLikedVideoAction implements IAction {
  name = 'youtube_liked_video';
  displayName = 'Video Liked';
  description = 'Triggers when you like a new video on YouTube';
  serviceName = 'google';
  triggerType = TriggerType.CRON;
  scope = ['https://www.googleapis.com/auth/youtube.readonly'];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(YoutubeLikedVideoAction.name);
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
      // Get the user's liked videos playlist
      const response = await axios.get(
        'https://www.googleapis.com/youtube/v3/videos',
        {
          params: {
            part: 'snippet,contentDetails',
            myRating: 'like',
            maxResults: 1,
          },
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
          },
        }
      );

      const videos = response.data.items;
      if (!videos || videos.length === 0) {
        return false;
      }

      const latestVideo = videos[0];
      const latestVideoId = latestVideo.id;

      if (latestVideoId === config.lastVideoId) {
        return false;
      }

      this.logger.log(`New liked video detected: ${latestVideo.snippet.title}`);

      await this.prisma.userArea.update({
        where: { id: userArea.id },
        data: {
          actionConfig: {
            lastVideoId: latestVideoId,
            lastVideoTitle: latestVideo.snippet.title,
            lastVideoChannel: latestVideo.snippet.channelTitle,
            lastVideoDescription: latestVideo.snippet.description?.substring(0, 200),
            lastVideoThumbnail: latestVideo.snippet.thumbnails?.high?.url || latestVideo.snippet.thumbnails?.default?.url,
            lastVideoUrl: `https://www.youtube.com/watch?v=${latestVideoId}`,
            lastRun: now.toISOString(),
          },
        },
      });

      return true;
    } catch (error: any) {
      this.logger.error(`Failed to check YouTube liked videos: ${error.message}`, error.response?.data);
      return false;
    }
  }
}
