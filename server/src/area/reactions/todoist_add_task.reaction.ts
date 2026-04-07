import { Injectable, Logger } from '@nestjs/common';
import { IReaction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class TodoistAddTaskReaction implements IReaction {
    name = 'todoist_add_task';
    displayName = 'Add Todoist Task';
    description = 'Adds a new task to your Todoist Inbox';
    serviceName = 'todoist';
    scope = ['task:add'];
    parameters: AreaParameter[] = [
        { name: 'content', type: 'string', required: true },
        { name: 'priority', type: 'string', required: false },
    ];

    private readonly logger = new Logger(TodoistAddTaskReaction.name);
    constructor(private readonly prisma: PrismaService) {}

    async execute(config: Record<string, any>, userArea: any): Promise<void> {
        const serviceData = await this.prisma.serviceData.findFirst({
            where: { userId: userArea.userId, provider: OauthProviders.TODOIST },
        });

        if (!serviceData) throw new Error('Todoist not connected');

        try {
            await axios.post(
                'https://api.todoist.com/rest/v2/tasks',
                { 
                    content: config.content,
                    priority: parseInt(config.priority) || 1 
                },
                {
                    headers: { Authorization: `Bearer ${serviceData.accessToken}` }
                }
            );
            this.logger.log('✅ Todoist task created');
        } catch (error) {
            this.logger.error(`❌ Todoist Error: ${error.message}`);
        }
    }
}
