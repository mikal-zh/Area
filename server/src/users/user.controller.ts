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
} from "@nestjs/common";
import { UserService } from "./user.service";
import { AuthService } from "src/auth/auth.service";
import { JwtAuthGuard } from "src/auth/jwt-auth.guard";
import {
  CreateUserDto,
  UserResponseDto,
  LoginResponseDto,
  MessageResponseDto,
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

const authClearCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/",
};

@ApiTags("Basic auth")
@Controller()
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly authService: AuthService
  ) {}

  @Post("register")
  @ApiOperation({
    summary: "Register a new user",
    description: "Creates a new user with email and password",
  })
  @ApiBody({
    type: CreateUserDto,
    examples: {
      "email-password": {
        summary: "Email and Password",
        value: {
          email: "user@example.com",
          password: "securePassword123",
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: "User successfully registered",
    type: MessageResponseDto,
  })
  @ApiConflictResponse({ description: "User with this email already exists" })
  async register(
    @Body() createUserDto: CreateUserDto
  ): Promise<MessageResponseDto> {
    return this.userService.register(createUserDto);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "User login",
    description: "Authenticates a user and returns a JWT token",
  })
  @ApiBody({
    type: LoginResponseDto,
    examples: {
      "standard-login": {
        summary: "Standard Login",
        value: {
          email: "user@example.com",
          password: "securePassword123",
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: "Login successful",
    type: LoginResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: "Invalid credentials or user does not exist",
  })
  async login(
    @Body() loginUserDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<LoginResponseDto> {
    const result = await this.authService.signIn(loginUserDto);

    res.cookie("access-token", result.accessToken, authCookieOptions);

    return { message: "Login successful" };
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "User logout",
    description: "Logs out the user by clearing the access token cookie",
  })
  @ApiResponse({
    status: 200,
    description: "Logout successful",
    type: MessageResponseDto,
  })
  async logout(
    @Res({ passthrough: true }) res: Response
  ): Promise<MessageResponseDto> {
    res.clearCookie("access-token", authClearCookieOptions);
    res.clearCookie("AuthCallback", authClearCookieOptions);
    return { message: "Logout successful" };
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
  async refreshToken(@Req() req: any, @Res({ passthrough: true }) res): Promise<{ id: string; email: string; message: string; newToken: boolean }> {
    const newToken = await this.authService.createTokenForOAuthUser(req.user);

    res.cookie("access-token", newToken, authCookieOptions);

    return {
      id: req.user.id.toString(),
      email: req.user.email,
      message: "Token refreshed successfully",
      newToken: true
    };
  }
}
