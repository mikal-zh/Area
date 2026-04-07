import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppService } from './app.service';
import { AreaService } from './area/area.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly areaService: AreaService,
    private readonly configService: ConfigService
  ) {}

  @Get('about.json')
  async get_about() {
    const services = await this.areaService.get_all_services_with_actions_reactions();

    return {
      client: {
        host: this.configService.get('SERVER_HOST'),
      },
      server: {
        current_time: Math.floor(Date.now() / 1000),
        services: services
      }
    };
  }
}
