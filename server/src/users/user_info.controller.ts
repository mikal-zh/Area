import {
  Controller,
  Get,
  Post,
  Body,
  Res,
  HttpCode,
  UseGuards,
  HttpStatus,
  Req,
  Patch,
  Param,
  Delete,
  NotFoundException,
} from "@nestjs/common";
import { UserService } from "./user.service";
import { AuthService } from "src/auth/auth.service";
import { AreaService } from "src/area/area.service";
import { JwtAuthGuard } from "src/auth/jwt-auth.guard";
import {
  CreateUserDto,
  UserResponseDto,
  LoginResponseDto,
  MessageResponseDto,
  UserAreaResponseDto,
  CreateUserAreaDto,
  UpdateUserAreaDto,
  UserDto,
} from "./dto/user.dto";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiUnauthorizedResponse,
  ApiConflictResponse,
  ApiParam,
} from "@nestjs/swagger";
import type { RequestWithUser } from "src/common/types/request-with-user";
import type { CookieOptions, Response } from "express";

const isProduction = process.env.NODE_ENV === "production";
const authCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  maxAge: 60 * 60 * 1000,
};

@ApiTags("user")
@Controller("user")
export class UserInfoController {
  constructor(
    private readonly userService: UserService,
    private readonly authService: AuthService,
    private readonly areaService: AreaService
  ) {}

  @ApiOperation({ summary: 'Get all users (admin/dev only)' })
  @ApiResponse({ status: 200, type: [UserDto] })
  @Get()
  async get_all_users() {
    return this.userService.get_all_users();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get currently logged-in user' })
  @ApiResponse({ status: 200, type: UserDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get('me')
  async get_current_user(@Req() req: RequestWithUser) {
    const userId = req.user?.id;
    if (!userId) throw new NotFoundException('Invalid user token');
    return this.userService.get_user_by_id(userId);
  }

  @Get('logged_in')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get logged in user information",
    description: "Returns the current authenticated user's information"
  })
  @ApiResponse({
    status: 200,
    description: "User information retrieved successfully",
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        email: { type: 'string' }
      }
    }
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - Invalid or missing token"
  })
  async getLoggedInUser(@Req() req: any): Promise<{ id: string; email: string }> {
      return {
          id: req.user.id.toString(),
          email: req.user.email
      };
  }

  @Post('refresh')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Refresh user token",
    description: "Validates current token and returns a new one with extended expiration"
  })
  @ApiResponse({
    status: 200,
    description: "Token refreshed successfully",
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        email: { type: 'string' },
        message: { type: 'string' },
        newToken: { type: 'boolean' }
      }
    }
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - Invalid or missing token"
  })
  async refreshToken(@Req() req: any, @Res({ passthrough: true }) res: Response): Promise<{ id: string; email: string; message: string; newToken: boolean }> {
      const newToken = await this.authService.createTokenForOAuthUser(req.user);

      res.cookie("access-token", newToken, authCookieOptions);

      return {
          id: req.user.id.toString(),
          email: req.user.email,
          message: "Token refreshed successfully",
          newToken: true
      };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get("areas")
  @ApiOperation({
    summary: "Get all automation areas created by the authenticated user",
  })
  @ApiResponse({
    status: 200,
    description: "List of user automation areas",
    type: [UserAreaResponseDto],
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - Invalid or missing token",
  })
  async get_user_areas(@Req() req: RequestWithUser) {
    return this.userService.get_user_areas(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post("areas")
  @ApiOperation({
    summary: "Create a new automation area for the authenticated user",
    description: "Create from template (with areaId) or directly (with actionId and reactions array)",
  })
  @ApiBody({ type: CreateUserAreaDto })
  @ApiResponse({
    status: 201,
    description: "Automation area created successfully",
    type: UserAreaResponseDto,
  })
  @ApiResponse({ status: 400, description: "Bad request - Invalid input" })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - Invalid or missing token",
  })
  async create_user_area(@Req() req: RequestWithUser, @Body() body: any) {
    // If areaId is provided, create from template
    if (body.areaId) {
      return this.areaService.create_user_area_from_template({
        ...body,
        userId: req.user.id,
      });
    }
    // Otherwise, create directly with actionId and reactions array
    return this.areaService.create_user_area({ ...body, userId: req.user.id });
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch("areas/:id")
  @ApiOperation({ summary: "Update an automation area by ID" })
  @ApiParam({
    name: "id",
    description: "UserArea ID",
    type: "number",
    example: 1,
  })
  @ApiBody({ type: UpdateUserAreaDto })
  @ApiResponse({
    status: 200,
    description: "Automation area updated successfully",
    type: UserAreaResponseDto,
  })
  @ApiResponse({ status: 400, description: "Bad request - Invalid input" })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - Invalid or missing token",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - Cannot update area of another user",
  })
  @ApiResponse({ status: 404, description: "Automation area not found" })
  async update_user_area(
    @Req() req: RequestWithUser,
    @Param("id") id: string,
    @Body() body: UpdateUserAreaDto
  ) {
    return this.userService.update_user_area(+id, req.user.id, body);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Delete("areas/:id")
  @ApiOperation({ summary: "Delete an automation area by ID" })
  @ApiParam({
    name: "id",
    description: "UserArea ID",
    type: "number",
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: "Automation area deleted successfully",
    schema: {
      example: { message: "Area deleted successfully" },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - Invalid or missing token",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - Cannot delete area of another user",
  })
  @ApiResponse({ status: 404, description: "Automation area not found" })
  async delete_user_area(@Req() req: RequestWithUser, @Param("id") id: string) {
    return this.userService.delete_user_area(+id, req.user.id);
  }
}
