import { Module, forwardRef } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { JwtModule } from '@nestjs/jwt';
import { AreaService } from './area.service';
import { AreaScheduler } from './area.scheduler';
import { PrismaModule } from '../db/prisma.module';
import { MailerModule } from '@nestjs-modules/mailer';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AreaController } from './area.controller';
import { ActionController } from './actions/action.controller';
import { ReactionController } from './reactions/reaction.controller';
import { ServiceController } from './services/service.controller';
import { WebhookModule } from '../webhooks/webhook.module';

@Module({
  imports: [
    PrismaModule,
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({ isGlobal: true }),
    forwardRef(() => WebhookModule),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '1h' },
      }),
      inject: [ConfigService],
    }),

    MailerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (config: ConfigService) => ({
        transport: {
          host: config.get('SMTP_HOST'),
          port: parseInt(config.get('SMTP_PORT', '587')),
          secure: false,
          auth: {
            user: config.get('SMTP_USER'),
            pass: config.get('SMTP_PASS'),
          },
        },
        defaults: {
          from: `"${config.get('MAIL_FROM_NAME', 'IFTTT Area')}" <${config.get('MAIL_FROM_ADDRESS', 'no-reply@example.com')}>`,
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AreaController, ActionController, ReactionController, ServiceController],
  providers: [
    AreaService,
    AreaScheduler,
  ],
  exports: [AreaService],
})
export class AreaModule {}
