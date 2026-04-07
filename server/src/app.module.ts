import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from 'src/app.controller';
import { AppService } from 'src/app.service';
import { AppVersionController } from 'src/app-version.controller';
import { validate } from 'src/env.validation';
import { PrismaModule } from 'src/db/prisma.module';
import { UserModule } from './users/user.module';
import { AuthModule } from './auth/auth.module';
import { AreaModule } from './area/area.module';
import { WebhookModule } from './webhooks/webhook.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      validate,
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    UserModule,
    AreaModule,
    WebhookModule
  ],
  controllers: [AppController, AppVersionController],
  providers: [AppService],
})
export class AppModule {}
