// actions/CalendlyNewEventAction.ts
import { Injectable, Logger } from '@nestjs/common';
import { IAction } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { TriggerType, OauthProviders } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class CalendlyNewEventAction implements IAction {
  name = 'calendly_new_event';
  displayName = 'New Calendly Event';
  description = 'Triggers when a new Calendly event is booked';
  serviceName = 'calendly';
  triggerType = TriggerType.CRON;
  scope = [];
  parameters = [];

  private readonly logger = new Logger(CalendlyNewEventAction.name);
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

    const serviceData = await this.prisma.serviceData.findFirst({
      where: {
        userId: userArea.userId,
        provider: OauthProviders.CALENDLY,
      },
    });

    if (!serviceData) {
      this.logger.warn(`No Calendly service connected for user ${userArea.userId}`);
      return false;
    }

    try {
      const response = await axios.get('https://api.calendly.com/scheduled_events?sort=start_time&count=1', {
        headers: { Authorization: `Bearer ${serviceData.accessToken}` },
      });

      const latestEvent = response.data.collection?.[0];
      if (!latestEvent)
        return false;

      if (latestEvent.uri === actionConfig.lastEventUri) {
        return false;
      }

      const eventCreatedAt = new Date(latestEvent.created_at);
      const diffEventMinutes = (now.getTime() - eventCreatedAt.getTime()) / 1000 / 60;

      if (diffEventMinutes > 1) {
        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...actionConfig,
              lastEventUri: latestEvent.uri,
              lastRun: now.toISOString(),
            },
          },
        });
        return false;
      }

      this.logger.log(`New Calendly event detected: ${latestEvent.name || latestEvent.event_type}`);

      await this.prisma.userArea.update({
        where: { id: userArea.id },
        data: {
          actionConfig: {
            ...actionConfig,
            lastEventUri: latestEvent.uri,
            lastEventName: latestEvent.name || latestEvent.event_type,
            lastEventStart: latestEvent.start_time,
            lastRun: now.toISOString(),
          },
        },
      });

      return true;
    } catch (error) {
      this.logger.error(`Failed to fetch Calendly events: ${error.message}`);
      return false;
    }
  }
}
