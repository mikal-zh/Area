import { Injectable, Logger } from '@nestjs/common';
import { IReaction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class SpotifyPlayReaction implements IReaction {
  name = 'spotify_play';
  displayName = 'Start Spotify Playback';
  description = 'Resumes or starts playback on your active Spotify device';
  serviceName = 'spotify';
  scope = ['user-modify-playback-state'];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(SpotifyPlayReaction.name);
  constructor(private readonly prisma: PrismaService) {}

  async execute(_: Record<string, any>, userArea: any): Promise<void> {
    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.SPOTIFY },
    });

    if (!serviceData) throw new Error('Spotify account not connected');

    try {
      await axios.put(
        'https://api.spotify.com/v1/me/player/play',
        {},
        {
          headers: { Authorization: `Bearer ${serviceData.accessToken}` },
        }
      );
      this.logger.log('✅ Spotify playback started');
    } catch (error) {
      // Souvent 404 si aucun appareil n'est actif
      this.logger.error(`❌ Spotify Error: ${error.response?.data?.error?.message || error.message}`);
    }
  }
}
