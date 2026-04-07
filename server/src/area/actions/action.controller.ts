import {
    Controller,
    Get,
    Post,
    Body,
    Req,
    UseGuards,
    Param,
} from "@nestjs/common";
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiOkResponse,
    ApiParam,
} from "@nestjs/swagger";
import { ActionDto } from "./dto/action.dto";
import { AreaService } from "../area.service";

@ApiTags("Actions")
@Controller("actions")
export class ActionController {
    constructor(private readonly area_service: AreaService) {}
    @Get()
    @ApiOperation({ summary: "Get all actions" })
    @ApiResponse({
        status: 200,
        description: "List of all actions",
        type: [ActionDto],
    })
    async get_all_actions(): Promise<ActionDto[]> {
        return this.area_service.get_actions();
    }
}
