import { AreaParameter, IAction } from '../interfaces';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, TriggerType } from '@prisma/client';
import axios from 'axios';

/**
 * GitHub Last Event Issue Action
 *
 * Checks if the latest event on a repository is a new issue.
 *
 * Example usage:
 * - Owner: "Mikanlover"
 * - Repository: "testAREA"
 *
 * The action will trigger when a brand new IssuesEvent is detected (under 1 minute).
 */
@Injectable()
export class GithubLastEventIssueAction implements IAction {
    private readonly logger = new Logger(GithubLastEventIssueAction.name);
    name = 'github_last_event_issue';
    description = 'Triggers when the latest event on a GitHub repository is a new issue';
    serviceName = 'github';
    displayName = 'GitHub Last Event is New Issue';
    parameters: AreaParameter[] = [
        { name: 'Owner', type: 'string', required: true },
        { name: 'Repository', type: 'string', required: true }
    ];
    scope = ['repo'];
    triggerType = TriggerType.CRON;

    constructor(private readonly prisma: PrismaService) {}

    async check(config: any, userArea: any): Promise<boolean> {
        const owner = config.owner || config.Owner;
        const repository = config.repository || config.Repository;

        if (!owner || !repository) {
            this.logger.error(`Missing required parameters: owner=${owner}, repository=${repository}`);
            return false;
        }

        const serviceData = await this.prisma.serviceData.findFirst({
            where: { userId: userArea.userId, provider: OauthProviders.GITHUB },
        });

        if (!serviceData) {
            this.logger.warn(`No GitHub service connected for user ${userArea.userId}`);
            return false;
        }

        try {
            const events = await this.getRepoEvents(owner, repository, serviceData.accessToken);

            if (!events || events.length === 0) {
                this.logger.debug(`No events found for ${owner}/${repository}`);
                return false;
            }

            const now = new Date();

            for (const event of events.slice(0, 10)) {
                if (event.type !== 'IssuesEvent' || event.payload?.action !== 'opened') {
                    continue;
                }

                const eventCreatedAt = new Date(event.created_at);
                const diffMinutes = (now.getTime() - eventCreatedAt.getTime()) / 1000 / 60;

                if (diffMinutes > 1) {
                    continue;
                }

                if (event.id === config.lastEventId) {
                    continue;
                }

                const updatedConfig = {
                    ...config,
                    lastEventId: event.id,
                    lastEventData: {
                        type: event.type,
                        actor: event.actor?.login,
                        repo: event.repo?.name,
                        issue: {
                            number: event.payload?.issue?.number,
                            title: event.payload?.issue?.title,
                            body: event.payload?.issue?.body,
                            url: event.payload?.issue?.html_url,
                            author: event.payload?.issue?.user?.login
                        },
                        createdAt: event.created_at
                    },
                    lastRun: now.toISOString(),
                };

                await this.prisma.userArea.update({
                    where: { id: userArea.id },
                    data: { actionConfig: updatedConfig },
                });

                this.logger.log(`New issue event detected for ${owner}/${repository}: ${event.payload?.issue?.title}`);
                return true;
            }

            return false;
        } catch (error) {
            this.logger.error(`Failed to check GitHub events for ${owner}/${repository}:`, error.message);
            return false;
        }
    }

    private async getRepoEvents(owner: string, repository: string, accessToken: string): Promise<any[]> {
        const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/events?per_page=10`;

        const response = await axios.get(url, {
            headers: {
                'Accept': 'application/vnd.github.v3+json',
                'Authorization': `Bearer ${accessToken}`,
                'User-Agent': 'AREA-App'
            }
        });

        return response.data;
    }
}
