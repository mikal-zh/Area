import { Injectable, Logger } from "@nestjs/common";
import { IAction, AreaParameter } from "../interfaces";
import { PrismaService } from "../../db/prisma.service";
import { OauthProviders, TriggerType, UserArea } from "@prisma/client";
import axios from "axios";

/**
 * Google Drive New File Action
 *
 * Checks if a new file has been added to the user"s Google Drive.
 * Polls the Drive API to detect new files since the last check.
 */
@Injectable()
export class DriveNewFileAction implements IAction {
  name = "drive_new_file";
  displayName = "New Google Drive File";
  description =
    "Triggers when a new file is added to your Google Drive in the last 2 minutes (max once every minute)";
  serviceName = "google";
  triggerType = TriggerType.CRON;
  scope = ["https://www.googleapis.com/auth/drive.readonly"];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(DriveNewFileAction.name);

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
        "https://www.googleapis.com/auth/drive.readonly"
      )
    ) {
      this.logger.error(
        `Drive read scope not available for user ${userArea.userId}`
      );
      return false;
    }

    try {
      // Calculate the time window for new files (last 2 minutes to account for delays)
      const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);
      const query = `createdTime > "${twoMinutesAgo.toISOString()}"`;

      const response = await axios.get(
        "https://www.googleapis.com/drive/v3/files",
        {
          params: {
            q: query,
            fields: "files(id,name,createdTime,mimeType)",
            orderBy: "createdTime desc",
            pageSize: 10,
          },
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
          },
        }
      );

      const files = response.data.files || [];

      if (files.length > 0) {
        const mostRecentFileId = files[0].id;
        const lastFileId = config.lastFileId;

        // If this is the first run (no lastFileId), trigger and initialize
        if (!lastFileId) {
          this.logger.log(
            `First run - triggering for ${files.length} existing file(s) for user ${userArea.userId}`
          );
          await this.prisma.userArea.update({
            where: { id: userArea.id },
            data: {
              actionConfig: {
                ...config,
                lastFileId: mostRecentFileId,
              },
            },
          });
          return true;
        }

        // Check if the most recent file is the same as the last one we processed
        if (mostRecentFileId === lastFileId) {
          this.logger.log(
            `Most recent file is the same as last processed file for user ${userArea.userId}`
          );
          return false;
        }

        this.logger.log(
          `Found ${files.length} file(s) created in the last 2 minutes in Google Drive for user ${userArea.userId}`,
        );

        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...config,
              lastFileId: mostRecentFileId,
            },
          },
        });

        return true;
      }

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
      this.logger.error(`Failed to check Google Drive files: ${error.message}`);
      if (error.response) {
        this.logger.error(
          `API Response: ${JSON.stringify(error.response.data)}`
        );
      }
      return false;
    }
  }
}
