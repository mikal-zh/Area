import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/db/prisma.service";
import { User } from "@prisma/client";
import {
  CreateUserDto,
  MessageResponseDto,
  UserDto,
  UserResponseDto,
} from "./dto/user.dto";
import * as bcrypt from "bcrypt";

@Injectable()
export class UserService {
  private readonly saltRounds = 10;

  constructor(private prisma: PrismaService) {}

  async register(createUserDto: CreateUserDto): Promise<MessageResponseDto> {
    const isUserExist = await this.prisma.user.findUnique({
      where: { email: createUserDto.email },
    });

    if (isUserExist) {
      throw new Error("User with this email already exists");
    }

    let hashedPassword: string | undefined;
    if (createUserDto.password) {
      hashedPassword = await bcrypt.hash(
        createUserDto.password,
        this.saltRounds
      );
    }

    const user = await this.prisma.user.create({
      data: {
        email: createUserDto.email,
        password: hashedPassword,
      },
    });

    return {
      message: "User successfully registered",
    };
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
      include: { oauth: true },
    });
  }

  async findById(id: number): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
      include: { oauth: true },
    });
  }

  async getUserProfile(userId: number): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error("User not found");
    }

    return {
      id: user.id,
      email: user.email,
    };
  }

  async get_user_areas(userId: number) {
    return this.prisma.userArea.findMany({
      where: { userId },
      include: {
        action: { include: { service: true } },
        reactions: {
          include: { reaction: { include: { service: true } } },
          orderBy: { order: 'asc' },
        },
      },
    });
  }

  async create_user_area(data: {
    name?: string;
    description?: string;
    userId: number;
    actionId: number;
    actionConfig?: any;
    reactions: Array<{
      reactionId: number;
      reactionConfig?: any;
    }>;
  }) {
    if (!data.actionId || !data.reactions?.length) {
      throw new Error("Missing actionId or reactions to create UserArea");
    }

    return this.prisma.$transaction(async (prisma) => {
      const userArea = await prisma.userArea.create({
        data: {
          name: data.name ?? "Unnamed",
          description: data.description ?? null,
          userId: data.userId,
          actionId: data.actionId,
          actionConfig: data.actionConfig ?? {},
          reactions: {
            create: data.reactions.map((r, index) => ({
              reactionId: r.reactionId,
              reactionConfig: r.reactionConfig ?? {},
              order: index,
            })),
          },
        },
        include: {
          action: { include: { service: true } },
          reactions: {
            include: { reaction: { include: { service: true } } },
            orderBy: { order: 'asc' },
          },
        },
      });

      return userArea;
    });
  }

  async update_user_area(id: number, userId: number, data: any) {
    const userArea = await this.prisma.userArea.findUnique({
      where: { id },
    });

    if (!userArea) {
      throw new NotFoundException(`UserArea ${id} not found`);
    }

    if (userArea.userId !== userId) {
      throw new NotFoundException(`UserArea ${id} not found`);
    }

    return this.prisma.userArea.update({
      where: { id },
      data,
    });
  }

  async delete_user_area(id: number, userId: number) {
    const userArea = await this.prisma.userArea.findUnique({
      where: { id },
    });

    if (!userArea) {
      throw new NotFoundException(`UserArea ${id} not found`);
    }

    if (userArea.userId !== userId) {
      throw new NotFoundException(`UserArea ${id} not found`);
    }

    return this.prisma.userArea.delete({
      where: { id },
    });
  }

  async get_all_users(): Promise<UserDto[]> {
    const users = await this.prisma.user.findMany({
      include: {
        oauth: true,
        service: true,
      },
    });

    return users.map(user => ({
      id: user.id,
      email: user.email,
      oauth: user.oauth.map(o => ({ id: o.id, name: o.provider })),
      service: user.service.map(s => ({ id: s.id, serviceId: s.serviceId, provider: s.provider })),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }));
  }

  async get_user_by_id(userId: number): Promise<UserDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { oauth: true, service: true },
    });

    if (!user) throw new NotFoundException(`User ${userId} not found`);

    return {
      id: user.id,
      email: user.email,
      oauth: user.oauth.map(o => ({ id: o.id, name: o.provider })),
      service: user.service.map(s => ({ id: s.id, serviceId: s.serviceId, provider: s.provider })),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
