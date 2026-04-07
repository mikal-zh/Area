import { Injectable, Logger } from '@nestjs/common';
import { IAction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, TriggerType, UserArea } from '@prisma/client';
import axios from 'axios';

/**
 * Google Calendar Deleted Event Action
 *
 * Checks if an event has been deleted/cancelled in the user's Google Calendar.
 * Polls the Calendar API to detect deleted events since the last check.
 */
@Injectable()
export class CalendarDeletedEventAction implements IAction {
  name = 'calendar_deleted_event';
  displayName = 'Google Calendar Event Deleted';
  description =
    'Triggers when an event is newly deleted or cancelled in your Google Calendar in the last 2 minutes (max once every minute)';
  serviceName = 'google';
  triggerType = TriggerType.CRON;
  scope = [
    'https://www.googleapis.com/auth/calendar.readonly',
    'https://www.googleapis.com/auth/calendar.events.readonly',
  ];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(CalendarDeletedEventAction.name);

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
      // Calculate the time window for deleted events (last 2 minutes to account for delays)
      const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);

      const response = await axios.get(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events',
        {
          params: {
            updatedMin: twoMinutesAgo.toISOString(),
            showDeleted: true,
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

      // Filter for deleted/cancelled events
      const deletedEvents = events.filter((event: any) => {
        return event.status === 'cancelled';
      });

      if (deletedEvents.length > 0) {
        const mostRecentEventId = deletedEvents[deletedEvents.length - 1].id;
        const lastEventId = config.lastDeletedEventId;

        // If this is the first run (no lastEventId), trigger and initialize
        if (!lastEventId) {
          this.logger.log(
            `First run - triggering for ${deletedEvents.length} existing deleted event(s) for user ${userArea.userId}`
          );
          await this.prisma.userArea.update({
            where: { id: userArea.id },
            data: {
              actionConfig: {
                ...config,
                lastDeletedEventId: mostRecentEventId,
              },
            },
          });
          return true;
        }

        // Check if the most recent deleted event is the same as the last one we processed
        if (mostRecentEventId === lastEventId) {
          this.logger.log(
            `Most recent deleted event is the same as last processed event for user ${userArea.userId}`
          );
          return false;
        }

        this.logger.log(
          `Found ${deletedEvents.length} deleted event(s) in Google Calendar for user ${userArea.userId}`,
        );

        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...config,
              lastDeletedEventId: mostRecentEventId,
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
          },
        },
      });

      return false;
    } catch (error) {
      this.logger.error(`Failed to check Google Calendar deleted events: ${error.message}`);
      if (error.response) {
        this.logger.error(
          `API Response: ${JSON.stringify(error.response.data)}`
        );
      }
      return false;
    }
  }
}
