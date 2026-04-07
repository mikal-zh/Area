import { Injectable, Logger } from '@nestjs/common';
import { IReaction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders } from '@prisma/client';
import axios from 'axios';

/**
 * Spotify Previous Reaction
 *
 * Goes back to the previous track in the user's Spotify playback queue.
 */
@Injectable()
export class SpotifyPreviousReaction implements IReaction {
  name = 'spotify_previous';
  displayName = 'Previous Track';
  description = 'Goes back to the previous track in your Spotify playback';
  serviceName = 'spotify';
  scope = ['user-modify-playback-state'];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(SpotifyPreviousReaction.name);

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
        'https://api.spotify.com/v1/me/player/previous',
        {},
        {
          headers: { Authorization: `Bearer ${serviceData.accessToken}` },
        }
      );
      this.logger.log('✅ Spotify: Went to previous track');
    } catch (error: any) {
      const errorMessage = error.response?.data?.error?.message || error.message;
      if (error.response?.status === 404) {
        this.logger.warn('⚠️ Spotify: No active device found');
        throw new Error('No active Spotify device found. Please start playback on a device first.');
      }
      this.logger.error(`❌ Spotify Previous Error: ${errorMessage}`);
      throw new Error(`Failed to go to previous track: ${errorMessage}`);
    }
  }
}
