import { Injectable, Logger } from '@nestjs/common';
import { IAction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, TriggerType, UserArea } from '@prisma/client';
import axios from 'axios';

/**
 * Google Calendar Updated Event Action
 *
 * Checks if an event has been updated in the user's Google Calendar.
 * Polls the Calendar API to detect updated events since the last check.
 */
@Injectable()
export class CalendarUpdatedEventAction implements IAction {
  name = 'calendar_updated_event';
  displayName = 'Google Calendar Event Updated';
  description =
    'Triggers when an event is updated in your Google Calendar in the last 2 minutes (max once every minute)';
  serviceName = 'google';
  triggerType = TriggerType.CRON;
  scope = [
    'https://www.googleapis.com/auth/calendar.readonly',
    'https://www.googleapis.com/auth/calendar.events.readonly',
  ];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(CalendarUpdatedEventAction.name);

  constructor(private readonly prisma: PrismaService) {}

  async check(
    config: Record<string, any>,
    userArea: UserArea
  ): Promise<boolean> {
    const now = new Date();

    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.GOOGLE },
    });

    if (!serviceData) {
      this.logger.warn(
        `No Google service connected for user ${userArea.userId}`
      );
      return false;
    }

    if (
      !serviceData.scope.includes(
        'https://www.googleapis.com/auth/calendar.readonly'
      ) &&
      !serviceData.scope.includes(
        'https://www.googleapis.com/auth/calendar.events.readonly'
      )
    ) {
      this.logger.error(
        `Calendar read scope not available for user ${userArea.userId}`
      );
      return false;
    }

    try {
      // Calculate the time window for updated events (last 2 minutes to account for delays)
      const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);

      const response = await axios.get(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events',
        {
          params: {
            updatedMin: twoMinutesAgo.toISOString(),
            singleEvents: true,
            orderBy: 'updated',
            maxResults: 10,
          },
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
          },
        }
      );

      const events = response.data.items || [];

      // Filter for updated events (not newly created)
      const updatedEvents = events.filter((event: any) => {
        const createdTime = new Date(event.created);
        const updatedTime = new Date(event.updated);
        return updatedTime >= twoMinutesAgo && createdTime < twoMinutesAgo;
      });

      if (updatedEvents.length > 0) {
        const mostRecentEventId = updatedEvents[updatedEvents.length - 1].id;
        const lastEventId = config.lastUpdatedEventId;

        // If this is the first run (no lastEventId), trigger and initialize
        if (!lastEventId) {
          this.logger.log(
            `First run - triggering for ${updatedEvents.length} existing updated event(s) for user ${userArea.userId}`
          );
          await this.prisma.userArea.update({
            where: { id: userArea.id },
            data: {
              actionConfig: {
                ...config,
                lastUpdatedEventId: mostRecentEventId,
              },
            },
          });
          return true;
        }

        // Check if the most recent updated event is the same as the last one we processed
        if (mostRecentEventId === lastEventId) {
          this.logger.log(
            `Most recent updated event is the same as last processed event for user ${userArea.userId}`
          );
          return false;
        }

        this.logger.log(
          `Found ${updatedEvents.length} updated event(s) in Google Calendar for user ${userArea.userId}`,
        );

        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...config,
              lastUpdatedEventId: mostRecentEventId,
            },
          },
        });

        return true;
      }

      // Initialize or update config even if no events found
      await this.prisma.userArea.update({
        where: { id: userArea.id },
        data: {
          actionConfig: {
            ...config,
            lastRun: now.toISOString(),
          },
        },
      });

      return false;
    } catch (error) {
      this.logger.error(`Failed to check Google Calendar updated events: ${error.message}`);
      if (error.response) {
        this.logger.error(
          `API Response: ${JSON.stringify(error.response.data)}`
        );
      }
      return false;
    }
  }
}
