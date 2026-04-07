import { Injectable, Logger } from '@nestjs/common';
import { IAction } from '../interfaces';
import axios from 'axios';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, TriggerType } from '@prisma/client';

@Injectable()
export class StravaNewActivityAction implements IAction {
  name = 'strava_new_activity';
  displayName = 'New Strava Activity';
  description = 'Triggers when a new Strava activity is detected';
  serviceName = 'strava';
  triggerType = TriggerType.CRON;
  scope = ['activity:read'];
  parameters = [];

  private readonly logger = new Logger(StravaNewActivityAction.name);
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
      where: { userId: userArea.userId, provider: OauthProviders.STRAVA },
    });
    if (!serviceData) {
      this.logger.warn(`No Strava service connected for user ${userArea.userId}`);
      return false;
    }

    try {
      const response = await axios.get('https://www.strava.com/api/v3/athlete/activities?per_page=1', {
        headers: { Authorization: `Bearer ${serviceData.accessToken}` },
      });

      const latestActivity = response.data?.[0];
      if (!latestActivity)
        return false;

      if (latestActivity.id !== config.lastActivityId) {
        const activityStartDate = new Date(latestActivity.start_date);
        const diffActivityMinutes = (now.getTime() - activityStartDate.getTime()) / 1000 / 60;

        if (diffActivityMinutes > 1) {
          await this.prisma.userArea.update({
            where: { id: userArea.id },
            data: {
              actionConfig: {
                ...config,
                lastActivityId: latestActivity.id,
                lastRun: now.toISOString(),
              },
            },
          });
          return false;
        }

        this.logger.log(`New Strava activity detected: ${latestActivity.name}`);

        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              lastActivityId: latestActivity.id,
              lastActivityName: latestActivity.name,
              lastActivityType: latestActivity.type,
              lastActivityDistance: latestActivity.distance,
              lastActivityMovingTime: latestActivity.moving_time,
              lastActivityStartDate: latestActivity.start_date,
              lastActivityUrl: latestActivity.permalink,
              lastRun: now.toISOString(),
            },
          },
        });

        return true;
      }

      return false;
    } catch (error) {
      this.logger.error(`Failed to check Strava activities: ${error.message}`);
      return false;
    }
  }
}
