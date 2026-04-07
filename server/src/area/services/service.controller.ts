import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiOkResponse,
} from "@nestjs/swagger";
import { AreaService } from "../area.service";
import { ServiceDto } from "./dto/service.dto";
import { ActionDto } from "../actions/dto/action.dto";
import { ReactionDto } from "../reactions/dto/reaction.dto";

@ApiTags("Services")
@Controller("services")
export class ServiceController {
    constructor(private readonly area_service: AreaService) {}
@Get()
  @ApiOperation({ summary: "Get all services with actions and reactions" })
  @ApiResponse({
    status: 200,
    description: "List of all services",
    type: [ServiceDto],
  })
  async getall_services(): Promise<ServiceDto[]> {
    return this.area_service.get_services();
  }

  @Get(":serviceId/actions")
  @ApiOperation({
    summary: "Get all actions for a specific service",
    description:
      "Retrieves all available actions associated with the specified service ID.",
  })
  @ApiParam({
    name: "serviceId",
    type: Number,
    description: "ID of the service to retrieve actions from",
    example: 1,
  })
  @ApiOkResponse({
    type: [ActionDto],
    description: "List of actions for the given service",
  })
  async get_actions_by_service(
    @Param("serviceId", ParseIntPipe) serviceId: number
  ): Promise<ActionDto[]> {
    return this.area_service.get_actions_by_service(serviceId);
  }

  @Get(":serviceId/reactions")
  @ApiOperation({
    summary: "Get all reactions for a specific service",
    description:
      "Retrieves all available reactions associated with the specified service ID.",
  })
  @ApiParam({
    name: "serviceId",
    type: Number,
    description: "ID of the service to retrieve reactions from",
    example: 1,
  })
  @ApiOkResponse({
    type: [ReactionDto],
    description: "List of reactions for the given service",
  })
  async get_reactions_by_service(
    @Param("serviceId", ParseIntPipe) serviceId: number
  ): Promise<ReactionDto[]> {
    return this.area_service.get_reactions_by_service(serviceId);
  }

}
