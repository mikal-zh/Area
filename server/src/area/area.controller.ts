import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  UseGuards,
  Logger,
} from "@nestjs/common";
import { AreaService } from "./area.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger";
import type { RequestWithUser } from "src/common/types/request-with-user";

@ApiTags("Areas")
@Controller("areas")
export class AreaController {
  private readonly logger = new Logger(AreaController.name);

  constructor(private readonly area_service: AreaService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  @ApiResponse({
    status: 201,
    description: "Must do to create user related area",
  })
  async create_user_area(@Body() payload: any, @Req() req: RequestWithUser) {
    const userId = req.user.id;
    return this.area_service.create_user_area({ ...payload, userId: userId });
  }

  @Get()
  @ApiOperation({ summary: "Get all public area templates", description: "Returns only pre-configured applet templates that admins have created. Personal user areas are NOT exposed here." })
  @ApiResponse({ status: 200, description: "List of pre-configured applet templates" })
  async get_all_area_templates() {
    return this.area_service.get_areas();
  }

  @Post("templates")
  @ApiOperation({ summary: "Create a new applet template (admin only)", description: "Creates a pre-configured applet template that will be visible in the Explore page" })
  @ApiResponse({ status: 201, description: "Template created successfully" })
  async create_template(@Body() payload: { name: string; description: string; actionId: number; reactionId: number }) {
    return this.area_service.create_template(payload);
  }
}
