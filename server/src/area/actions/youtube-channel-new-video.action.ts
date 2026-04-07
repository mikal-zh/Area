import { Injectable, Logger } from '@nestjs/common';
import { IAction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, TriggerType } from '@prisma/client';
import axios from 'axios';

/**
 * YouTube Channel New Video Action
 *
 * Checks if a new video has been uploaded to a specific YouTube channel.
 */
@Injectable()
export class YoutubeChannelNewVideoAction implements IAction {
  name = 'youtube_channel_new_video';
  displayName = 'Channel Has New Video';
  description = 'Triggers when a specific YouTube channel uploads a new video';
  serviceName = 'google';
  triggerType = TriggerType.CRON;
  scope = ['https://www.googleapis.com/auth/youtube.readonly'];
  parameters: AreaParameter[] = [
    {
      name: 'Channel ID',
      type: 'string',
      required: true,
    },
  ];

  private readonly logger = new Logger(YoutubeChannelNewVideoAction.name);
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

    const channelId = config['Channel ID'] || config.channelId;
    if (!channelId) {
      this.logger.error('Channel ID is required');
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
      // First, get the channel's uploads playlist ID
      const channelResponse = await axios.get(
        'https://www.googleapis.com/youtube/v3/channels',
        {
          params: {
            part: 'contentDetails,snippet',
            id: channelId,
          },
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
          },
        }
      );

      const channel = channelResponse.data.items?.[0];
      if (!channel) {
        this.logger.error(`Channel not found: ${channelId}`);
        return false;
      }

      const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads;
      if (!uploadsPlaylistId) {
        this.logger.error(`Uploads playlist not found for channel: ${channelId}`);
        return false;
      }

      // Get the latest video from the uploads playlist
      const playlistResponse = await axios.get(
        'https://www.googleapis.com/youtube/v3/playlistItems',
        {
          params: {
            part: 'snippet,contentDetails',
            playlistId: uploadsPlaylistId,
            maxResults: 1,
          },
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
          },
        }
      );

      const videos = playlistResponse.data.items;
      if (!videos || videos.length === 0) {
        return false;
      }

      const latestVideo = videos[0];
      const latestVideoId = latestVideo.contentDetails.videoId;

      // Check if this is a new video
      if (latestVideoId === actionConfig.lastVideoId) {
        return false;
      }

      // Check if the video was published within the last minute
      const publishedAt = new Date(latestVideo.snippet.publishedAt);
      const diffVideoMinutes = (now.getTime() - publishedAt.getTime()) / 1000 / 60;

      if (diffVideoMinutes > 1) {
        // Video is older than 1 minute, just update the lastVideoId
        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...actionConfig,
              lastVideoId: latestVideoId,
              lastRun: now.toISOString(),
            },
          },
        });
        return false;
      }

      this.logger.log(`New video detected on channel ${channel.snippet.title}: ${latestVideo.snippet.title}`);

      await this.prisma.userArea.update({
        where: { id: userArea.id },
        data: {
          actionConfig: {
            lastVideoId: latestVideoId,
            lastVideoTitle: latestVideo.snippet.title,
            lastVideoDescription: latestVideo.snippet.description?.substring(0, 200),
            lastVideoThumbnail: latestVideo.snippet.thumbnails?.high?.url || latestVideo.snippet.thumbnails?.default?.url,
            lastVideoUrl: `https://www.youtube.com/watch?v=${latestVideoId}`,
            lastVideoPublishedAt: latestVideo.snippet.publishedAt,
            channelTitle: channel.snippet.title,
            channelId: channelId,
            lastRun: now.toISOString(),
          },
        },
      });

      return true;
    } catch (error: any) {
      this.logger.error(`Failed to check YouTube channel videos: ${error.message}`, error.response?.data);
      return false;
    }
  }
}
