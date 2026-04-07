import { AreaParameter, IAction } from '../interfaces';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../db/prisma.service';
import { TriggerType } from '@prisma/client';

@Injectable()
export class CheckTimerMonthsAction implements IAction {
    name = 'check_timer_months';
    description = 'Triggers every X months';
    serviceName = 'timer';
    displayName = 'Timer (Months)';
    parameters: AreaParameter[] = [
        { name: 'Interval in months', type: 'string', required: true},
    ]
    scope = [];
    triggerType = TriggerType.CRON;

    constructor(private readonly prisma: PrismaService) {}

    async check(config: any, userArea: any): Promise<boolean> {
        const intervalMonths = parseInt(config['Interval in months'] || config.intervalMonths || '0');

        if (intervalMonths <= 0) {
            console.error('Invalid interval months:', config);
            return false;
        }

        const now = new Date();
        const last = config.lastRun ? new Date(config.lastRun) : new Date(0);

        const diffMonths = (now.getTime() - last.getTime()) / 1000 / 60 / 60 / 24 / 30;

        if (diffMonths >= intervalMonths) {
            const updatedConfig = {
                ...config,
                lastRun: now.toISOString(),
            };

            await this.prisma.userArea.update({
                where: { id: userArea.id },
                data: { actionConfig: updatedConfig },
            });

            return true;
        }
        return false;
    }
}
