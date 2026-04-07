import { Injectable, Logger } from '@nestjs/common';
import { IAction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, TriggerType, UserArea } from '@prisma/client';
import axios from 'axios';

/**
 * Google Calendar New Event Action
 *
 * Checks if a new event has been created in the user's Google Calendar.
 * Polls the Calendar API to detect new events since the last check.
 */
@Injectable()
export class CalendarNewEventAction implements IAction {
  name = 'calendar_new_event';
  displayName = 'New Google Calendar Event';
  description =
    'Triggers when a new event is created in your Google Calendar in the last 2 minutes (max once every minute)';
  serviceName = 'google';
  triggerType = TriggerType.CRON;
  scope = [
    'https://www.googleapis.com/auth/calendar.readonly',
    'https://www.googleapis.com/auth/calendar.events.readonly',
  ];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(CalendarNewEventAction.name);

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
      // Calculate the time window for detecting new events (last 2 minutes)
      const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);

      // Use updatedMin to get recently created/modified events
      // Then filter by creation time on our side
      const response = await axios.get(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events',
        {
          params: {
            updatedMin: twoMinutesAgo.toISOString(),
            singleEvents: true,
            orderBy: 'updated',
            maxResults: 50,
            showDeleted: false,
          },
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
          },
        }
      );

      const events = response.data.items || [];

      // Filter for newly created events (created time within the window)
      const newEvents = events.filter((event: any) => {
        if (!event.created) return false;
        const createdTime = new Date(event.created);
        return createdTime >= twoMinutesAgo && createdTime <= now;
      });

      if (newEvents.length > 0) {
        const mostRecentEventId = newEvents[newEvents.length - 1].id;
        const lastEventId = config.lastCreatedEventId;

        // If this is the first run (no lastEventId), trigger and initialize
        if (!lastEventId) {
          this.logger.log(
            `First run - triggering for ${newEvents.length} existing event(s) for user ${userArea.userId}`
          );
          await this.prisma.userArea.update({
            where: { id: userArea.id },
            data: {
              actionConfig: {
                ...config,
                lastCreatedEventId: mostRecentEventId,
              },
            },
          });
          return true;
        }

        // Check if the most recent event is the same as the last one we processed
        if (mostRecentEventId === lastEventId) {
          this.logger.log(
            `Most recent created event is the same as last processed event for user ${userArea.userId}`
          );
          return false;
        }

        this.logger.log(
          `Found ${newEvents.length} new event(s) in Google Calendar for user ${userArea.userId}`,
        );

        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...config,
              lastCreatedEventId: mostRecentEventId,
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
      this.logger.error(`Failed to check Google Calendar new events: ${error.message}`);
      if (error.response) {
        this.logger.error(
          `API Response: ${JSON.stringify(error.response.data)}`
        );
      }
      return false;
    }
  }
}
