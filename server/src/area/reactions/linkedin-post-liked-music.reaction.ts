import { Injectable, Logger } from '@nestjs/common';
import { IReaction } from '../interfaces';
import axios from 'axios';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders } from '@prisma/client';

@Injectable()
export class LinkedinPostLikedSongReaction implements IReaction {
  name = 'linkedin_post_liked_song';
  displayName = 'Post song liked';
  description = 'Publishes a post on LinkedIn when you like a new song';
  serviceName = 'linkedin';
  scope = ['w_member_social'];
  parameters = [];

  private readonly logger = new Logger(LinkedinPostLikedSongReaction.name);

  constructor(private readonly prisma: PrismaService) {}

  async execute(_: Record<string, any>, userArea: any): Promise<void> {
    const { lastTrackName, lastArtistName, lastTrackUrl } = userArea.actionConfig || {};
    if (!lastTrackName) {
      this.logger.warn('No Spotify liked song found in actionConfig.');
      return;
    }

    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.LINKEDIN },
    });
    if (!serviceData) {
      this.logger.warn(`No LinkedIn service connected for user ${userArea.userId}`);
      return;
    }

    const message = `I just liked "${lastTrackName}" by ${lastArtistName} on Spotify! Check it out: ${lastTrackUrl}`;

    try {
      await axios.post(
        'https://api.linkedin.com/v2/ugcPosts',
        {
          author: `urn:li:person:${serviceData.providerUserId}`,
          lifecycleState: 'PUBLISHED',
          specificContent: {
            'com.linkedin.ugc.ShareContent': {
              shareCommentary: { text: message },
              shareMediaCategory: 'NONE',
            },
          },
          visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
        },
        {
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      this.logger.log(`Posted on LinkedIn: ${message}`);
    } catch (error) {
      this.logger.error(`Failed to post on LinkedIn: ${error.message}`);
    }
  }
}
