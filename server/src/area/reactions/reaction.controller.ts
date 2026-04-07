import {
  Controller,
  Get,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
} from "@nestjs/swagger";
import { ReactionDto } from "./dto/reaction.dto";
import { AreaService } from "../area.service";

@ApiTags("Reactions")
@Controller("reactions")
export class ReactionController {
    constructor(private readonly area_service: AreaService) {}
    @Get()
    @ApiOperation({ summary: "Get all reactions" })
    @ApiResponse({
        status: 200,
        description: "List of all reactions",
        type: [ReactionDto],
    })
    async get_all_reactions(): Promise<ReactionDto[]> {
        return this.area_service.get_reactions();
    }
}
