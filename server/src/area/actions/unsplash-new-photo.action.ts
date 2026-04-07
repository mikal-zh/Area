import { Injectable, Logger } from '@nestjs/common';
import { IAction } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { TriggerType } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class UnsplashNewPhotoAction implements IAction {
  name = 'unsplash_new_photo';
  displayName = 'New Unsplash Photo';
  description = 'Triggers when a new photo is uploaded on Unsplash by a user';
  serviceName = 'unsplash';
  triggerType = TriggerType.CRON;
  scope = [];
  parameters = [];

  private readonly logger = new Logger(UnsplashNewPhotoAction.name);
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

    try {
      const response = await axios.get(`https://api.unsplash.com/photos?per_page=1&order_by=latest&client_id=${process.env.UNSPLASH_ACCESS_KEY}`);
      const latestPhoto = response.data?.[0];
      if (!latestPhoto)
        return false;

      if (latestPhoto.id === actionConfig.lastPhotoId) {
        return false;
      }

      const photoCreatedAt = new Date(latestPhoto.created_at);
      const diffPhotoMinutes = (now.getTime() - photoCreatedAt.getTime()) / 1000 / 60;

      if (diffPhotoMinutes > 1) {
        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...actionConfig,
              lastPhotoId: latestPhoto.id,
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
            lastPhotoId: latestPhoto.id,
            lastPhotoDescription: latestPhoto.description || latestPhoto.alt_description,
            lastPhotoUrl: latestPhoto.urls?.regular,
            lastRun: now.toISOString(),
          },
        },
      });
      this.logger.log(`New Unsplash photo detected: ${latestPhoto.id}`);
      return true;
    } catch (err) {
      this.logger.error(`Failed to fetch Unsplash photos: ${err.message}`);
      return false;
    }
  }
}
