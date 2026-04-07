import { Injectable, Logger } from '@nestjs/common';
import { IReaction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders } from '@prisma/client';
import axios from 'axios';

/**
 * Spotify Skip Reaction
 *
 * Skips to the next track in the user's Spotify playback queue.
 */
@Injectable()
export class SpotifySkipReaction implements IReaction {
  name = 'spotify_skip';
  displayName = 'Skip to Next Track';
  description = 'Skips to the next track in your Spotify playback queue';
  serviceName = 'spotify';
  scope = ['user-modify-playback-state'];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(SpotifySkipReaction.name);

  constructor(private readonly prisma: PrismaService) {}

  async execute(_: Record<string, any>, userArea: any): Promise<void> {
    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.SPOTIFY },
    });

    if (!serviceData) {
      throw new Error('Spotify account not connected. Please connect your Spotify account first.');
    }

    try {
      await axios.post(
        'https://api.spotify.com/v1/me/player/next',
        {},
        {
          headers: { Authorization: `Bearer ${serviceData.accessToken}` },
        }
      );
      this.logger.log('✅ Spotify: Skipped to next track');
    } catch (error: any) {
      const errorMessage = error.response?.data?.error?.message || error.message;
      if (error.response?.status === 404) {
        this.logger.warn('⚠️ Spotify: No active device found');
        throw new Error('No active Spotify device found. Please start playback on a device first.');
      }
      this.logger.error(`❌ Spotify Skip Error: ${errorMessage}`);
      throw new Error(`Failed to skip track: ${errorMessage}`);
    }
  }
}
