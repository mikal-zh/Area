import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { PrismaModule } from "src/db/prisma.module";
import { OauthModule } from "./oauth/oauth.module";
import { TokenRefreshScheduler } from "./token-refresher.scheduler";
import { ScheduleModule } from "@nestjs/schedule";
import { BaseService } from "./base-service";

import { GoogleService } from "./oauth/google.service";
import { GithubService } from "./oauth/github.service";
import { TwitchService } from "./oauth/twitch.service";
import { DiscordService } from "./oauth/discord.service";
import { CalendlyService } from "./oauth/calendly.service";
import { DropboxService } from "./oauth/dropbox.service";
import { FigmaService } from "./oauth/figma.service";
import { LinkedinService } from "./oauth/linkedin.service";
import { SlackService } from "./oauth/slack.service";
import { SpotifyService } from "./oauth/spotify.service";
import { StravaService } from "./oauth/strava.service";
import { UnsplashService } from "./oauth/unsplash.service";
import { TodoistService } from "./oauth/todoist.service";
import { RedditService } from "./oauth/reddit.service";

import { GoogleController } from "./controller/google.controller";
import { GithubController } from "./controller/github.controller";
import { TwitchController } from "./controller/twitch.controller";
import { DiscordController } from "./controller/discord.controller";
import { CalendlyController } from "./controller/calendly.controller";
import { DropboxController } from "./controller/dropbox.controller";
import { FigmaController } from "./controller/figma.controller";
import { LinkedinController } from "./controller/linkedin.controller";
import { SlackController } from "./controller/slack.controller";
import { SpotifyController } from "./controller/spotify.controller";
import { StravaController } from "./controller/strava.controller";
import { UnsplashController } from "./controller/unsplash.controller";
import { TodoistController } from "./controller/todoist.controller";
import { RedditController } from "./controller/reddit.controller";

@Module({
  imports: [
    PrismaModule,
    OauthModule,
    ScheduleModule.forRoot(),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>("JWT_SECRET"),
        signOptions: { expiresIn: "1h" },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [
    GoogleController,
    GithubController,
    TwitchController,
    DiscordController,
    CalendlyController,
    DropboxController,
    FigmaController,
    LinkedinController,
    SlackController,
    SpotifyController,
    StravaController,
    UnsplashController,
    RedditController,
    TodoistController,
  ],
  providers: [
    AuthService,
    JwtAuthGuard,
    JwtModule,
    TokenRefreshScheduler,
    GoogleService,
    GithubService,
    TwitchService,
    DiscordService,
    RedditService,
    CalendlyService,
    DropboxService,
    FigmaService,
    LinkedinService,
    SlackService,
    SpotifyService,
    StravaService,
    UnsplashService,
    TodoistService,
    {
      provide: "SERVICES",
      useFactory: (...managers: BaseService[]) => managers,
      inject: [
        GoogleService,
        GithubService,
        TwitchService,
        DiscordService,
        RedditService,
        CalendlyService,
        DropboxService,
        FigmaService,
        LinkedinService,
        SlackService,
        SpotifyService,
        StravaService,
        UnsplashService,
        TodoistService,
      ],
    },
  ],
  exports: [AuthService, JwtAuthGuard, JwtModule],
})
export class AuthModule {}
