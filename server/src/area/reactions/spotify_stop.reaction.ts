import { Injectable, Logger } from '@nestjs/common';
import { IReaction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders } from '@prisma/client';
import axios from 'axios';

/**
 * Spotify Stop Reaction
 *
 * Pauses/stops the user's Spotify playback.
 */
@Injectable()
export class SpotifyStopReaction implements IReaction {
  name = 'spotify_stop';
  displayName = 'Stop/Pause Playback';
  description = 'Stops (pauses) your Spotify playback';
  serviceName = 'spotify';
  scope = ['user-modify-playback-state'];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(SpotifyStopReaction.name);

  constructor(private readonly prisma: PrismaService) {}

  async execute(_: Record<string, any>, userArea: any): Promise<void> {
    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.SPOTIFY },
    });

    if (!serviceData) {
      throw new Error('Spotify account not connected. Please connect your Spotify account first.');
    }

    try {
      await axios.put(
        'https://api.spotify.com/v1/me/player/pause',
        {},
        {
          headers: { Authorization: `Bearer ${serviceData.accessToken}` },
        }
      );
      this.logger.log('✅ Spotify: Playback stopped/paused');
    } catch (error: any) {
      const errorMessage = error.response?.data?.error?.message || error.message;
      if (error.response?.status === 404) {
        this.logger.warn('⚠️ Spotify: No active device found');
        throw new Error('No active Spotify device found. Please start playback on a device first.');
      }
      if (error.response?.status === 403 && errorMessage.includes('already paused')) {
        this.logger.log('ℹ️ Spotify: Playback was already paused');
        return;
      }
      this.logger.error(`❌ Spotify Stop Error: ${errorMessage}`);
      throw new Error(`Failed to stop playback: ${errorMessage}`);
    }
  }
}
