import { Injectable, Logger } from '@nestjs/common';
import { IReaction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class GithubCreateIssueReaction implements IReaction {
    name = 'github_create_issue';
    displayName = 'Create GitHub Issue';
    description = 'Creates a new issue in a specific repository';
    serviceName = 'github';
    scope = ['repo'];
    parameters: AreaParameter[] = [
        { name: 'owner', type: 'string', required: true },
        { name: 'repo', type: 'string', required: true },
        { name: 'title', type: 'string', required: true },
        { name: 'body', type: 'string', required: false },
    ];

    private readonly logger = new Logger(GithubCreateIssueReaction.name);
    constructor(private readonly prisma: PrismaService) {}

    async execute(config: Record<string, any>, userArea: any): Promise<void> {
        const { owner, repo, title, body } = config;

        const serviceData = await this.prisma.serviceData.findFirst({
            where: { userId: userArea.userId, provider: OauthProviders.GITHUB },
        });

        if (!serviceData) throw new Error('GitHub account not connected');

        try {
            await axios.post(
                `https://api.github.com/repos/${owner}/${repo}/issues`,
                { title, body: body || 'Created via AREA' },
                {
                    headers: {
                        Authorization: `token ${serviceData.accessToken}`,
                        Accept: 'application/vnd.github.v3+json',
                    },
                }
            );
            this.logger.log(`✅ GitHub issue created in ${owner}/${repo}`);
        } catch (error) {
            this.logger.error(`❌ GitHub Error: ${error.message}`);
            throw error;
        }
    }
}
