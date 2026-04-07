import { Injectable, Logger } from "@nestjs/common";
import { IAction, AreaParameter } from "../interfaces";
import { PrismaService } from "../../db/prisma.service";
import { OauthProviders, TriggerType, UserArea } from "@prisma/client";
import axios from "axios";

/**
 * Google Drive File Deleted Action
 *
 * Checks if a file has been deleted from the user's Google Drive.
 * Polls the Drive API to detect deleted files since the last check.
 */
@Injectable()
export class DriveDeleteFileAction implements IAction {
  name = "drive_delete_file";
  displayName = "Google Drive File Deleted";
  description =
    "Triggers when a file is newly deleted from your Google Drive in the last 2 minutes (max once every minute)";
  serviceName = "google";
  triggerType = TriggerType.CRON;
  scope = ["https://www.googleapis.com/auth/drive.readonly"];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(DriveDeleteFileAction.name);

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
      // Get deleted files from the change history
      const response = await axios.get(
        "https://www.googleapis.com/drive/v3/changes",
        {
          params: {
            pageToken: config.pageToken || "1",
            fields: "changes(file(id,name,trashed),type),newStartPageToken",
            pageSize: 10,
          },
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
          },
        }
      );

      const changes = response.data.changes || [];
      const newPageToken = response.data.newStartPageToken;

      // Filter for deleted/trashed files
      const deletedFiles = changes.filter(
        (change: any) => change.file && (change.file.trashed || change.type === "file")
      );

      if (deletedFiles.length > 0) {
        const mostRecentDeletedFileId = deletedFiles[0].file.id;
        const lastDeletedFileId = config.lastDeletedFileId;

        // If this is the first run (no lastDeletedFileId), trigger and initialize
        if (!lastDeletedFileId) {
          this.logger.log(
            `First run - triggering for ${deletedFiles.length} existing deleted file(s) for user ${userArea.userId}`
          );
          await this.prisma.userArea.update({
            where: { id: userArea.id },
            data: {
              actionConfig: {
                ...config,
                lastDeletedFileId: mostRecentDeletedFileId,
                pageToken: newPageToken,
              },
            },
          });
          return true;
        }

        // Check if the most recent deleted file is the same as the last one we processed
        if (mostRecentDeletedFileId === lastDeletedFileId) {
          this.logger.log(
            `Most recent deleted file is the same as last processed file for user ${userArea.userId}`
          );
          return false;
        }

        this.logger.log(
          `Found ${deletedFiles.length} file(s) deleted in Google Drive for user ${userArea.userId}`,
        );

        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...config,
              lastDeletedFileId: mostRecentDeletedFileId,
              pageToken: newPageToken,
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
            pageToken: newPageToken,
          },
        },
      });

      return false;
    } catch (error) {
      this.logger.error(`Failed to check Google Drive deleted files: ${error.message}`);
      if (error.response) {
        this.logger.error(
          `API Response: ${JSON.stringify(error.response.data)}`
        );
      }
      return false;
    }
  }
}
