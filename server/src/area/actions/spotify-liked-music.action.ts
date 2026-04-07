import { Injectable, Logger } from '@nestjs/common';
import { IAction } from '../interfaces';
import axios from 'axios';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, TriggerType } from '@prisma/client';

@Injectable()
export class SpotifyLikedSongAction implements IAction {
  name = 'spotify_liked_song';
  displayName = 'Liked a new song';
  description = 'Triggers when you like a new song';
  serviceName = 'spotify';
  triggerType = TriggerType.CRON;
  scope = ['user-library-read'];
  parameters = [];

  private readonly logger = new Logger(SpotifyLikedSongAction.name);
  private readonly INTERVAL_MINUTES = 1;

  constructor(private readonly prisma: PrismaService) {}

  async check(_: Record<string, any>, userArea: any): Promise<boolean> {
    const now = new Date();
    const config = userArea.actionConfig || {};
    const lastRun = config.lastRun ? new Date(config.lastRun) : new Date(0);
    const diffMinutes = (now.getTime() - lastRun.getTime()) / 1000 / 60;
    if (diffMinutes < this.INTERVAL_MINUTES)
      return false;

    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.SPOTIFY },
    });
    if (!serviceData) {
      this.logger.warn(`No Spotify service connected for user ${userArea.userId}`);
      return false;
    }

    try {
      const response = await axios.get('https://api.spotify.com/v1/me/tracks?limit=1', {
        headers: { Authorization: `Bearer ${serviceData.accessToken}` },
      });

      const latestItem = response.data.items?.[0];
      const latestTrack = latestItem?.track;
      if (!latestTrack)
        return false;

      if (latestTrack.id !== config.lastTrackId) {
        const addedAt = new Date(latestItem.added_at);
        const diffAddedMinutes = (now.getTime() - addedAt.getTime()) / 1000 / 60;

        if (diffAddedMinutes > 1) {
          await this.prisma.userArea.update({
            where: { id: userArea.id },
            data: {
              actionConfig: {
                ...config,
                lastTrackId: latestTrack.id,
                lastRun: now.toISOString(),
              },
            },
          });
          return false;
        }

        this.logger.log(`New liked song detected: ${latestTrack.name}`);

        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              lastTrackId: latestTrack.id,
              lastTrackName: latestTrack.name,
              lastArtistName: latestTrack.artists.map(a => a.name).join(', '),
              lastTrackUrl: latestTrack.external_urls.spotify,
              lastRun: now.toISOString(),
            },
          },
        });

        return true;
      }

      return false;
    } catch (error) {
      this.logger.error(`Failed to check Spotify liked songs: ${error.message}`);
      return false;
    }
  }
}
