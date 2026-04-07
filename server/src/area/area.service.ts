import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { ModuleRef } from "@nestjs/core";
import { PrismaService } from "../db/prisma.service";
import { ActionLoader } from "./loader/action_loader";
import { ReactionLoader } from "./loader/reaction_loader";
import { IAction, IReaction } from "./interfaces";
import { ReactionDto } from "./reactions/dto/reaction.dto";
import { ActionDto } from "./actions/dto/action.dto";
import { ServiceDto } from "./services/dto/service.dto";
import { AreaParameterDto } from "./dto/area-parameter.dto";
import { $Enums, Area, Prisma, TriggerType } from "@prisma/client";

@Injectable()
export class AreaService implements OnModuleInit {
  private readonly logger = new Logger(AreaService.name);
  private actions: Record<string, IAction> = {};
  private reactions: Record<string, IReaction> = {};

  constructor(
    private readonly prisma: PrismaService,
    private readonly moduleRef: ModuleRef
  ) {}

  async onModuleInit() {
    this.actions = await ActionLoader.loadActions(this.moduleRef);
    this.reactions = await ReactionLoader.loadReactions(this.moduleRef);

    await this.sync_services_actions_reactions_to_db();
  }

  async sync_services_actions_reactions_to_db() {
    // Services that don't require OAuth authentication
    const nonOAuthServices = ['timer', 'weather', 'sms', 'mailer'];

    for (const [name, action] of Object.entries(this.actions)) {
      const serviceName = action.serviceName || "unknown";
      const requiresOAuth = !nonOAuthServices.includes(serviceName.toLowerCase());

      let service = await this.prisma.service.upsert({
        where: { name: serviceName },
        update: { requiresOAuth },
        create: { name: serviceName, requiresOAuth },
      });

      const newAction = await this.prisma.action.upsert({
        where: {
          name: name,
        },
        update: {
          description: action.description,
          displayName: action.displayName || name,
          parameters: JSON.parse(JSON.stringify(action.parameters)) || {},
          scope: action.scope || [],
        },
        create: {
          name,
          description: action.description,
          displayName: action.displayName || name,
          parameters: JSON.parse(JSON.stringify(action.parameters)) || {},
          scope: action.scope || [],
          triggerType: action.triggerType,
          serviceId: service.id,
        },
      });
      this.logger.log(`New action:\n${newAction.name}`);
    }

    for (const [name, reaction] of Object.entries(this.reactions)) {
      const serviceName = reaction.serviceName || "GOOGLE";
      const requiresOAuth = !nonOAuthServices.includes(serviceName.toLowerCase());

      let service = await this.prisma.service.upsert({
        where: { name: serviceName },
        update: { requiresOAuth },
        create: { name: serviceName, requiresOAuth },
      });

      const newReaction = await this.prisma.reaction.upsert({
        where: { name },
        update: {
          description: reaction.description,
          displayName: reaction.displayName || name,
          parameters: JSON.parse(JSON.stringify(reaction.parameters)) || {},
          scope: reaction.scope || [],
        },
        create: {
          name,
          description: reaction.description,
          displayName: reaction.displayName || name,
          parameters: JSON.parse(JSON.stringify(reaction.parameters)) || {},
          scope: reaction.scope || [],
          serviceId: service.id,
        },
      });
      this.logger.log(`New reaction:\n${newReaction}`);
    }

    this.logger.log(
      `Synced ${Object.keys(this.actions).length} actions and ${Object.keys(this.reactions).length} reactions to the DB.`
    );
  }

  async process_all_cron_user_areas() {
    const user_areas = await this.prisma.userArea.findMany({
      where: {
        active: true,
        action: { triggerType: TriggerType.CRON },
      },
      include: {
        action: { include: { service: true } },
        reactions: {
          include: { reaction: { include: { service: true } } },
          orderBy: { order: 'asc' },
        },
        user: true,
      },
    });

    this.logger.debug(`Found ${user_areas.length} active CRON user areas to process`);

    for (const ua of user_areas) {
      this.logger.debug(`Processing UserArea ${ua.id}: ${ua.name}`);
      const action = this.actions[ua.action.name];

      if (!action) {
        this.logger.warn(`Action not found for UserArea ${ua.id}: ${ua.action.name}`);
        continue;
      }

      try {
        this.logger.debug(`Checking trigger for UserArea ${ua.id}`);
        const triggered = await action.check(ua.actionConfig, ua);

        if (triggered) {
          this.logger.log(`UserArea ${ua.id} triggered! Executing ${ua.reactions.length} reaction(s)...`);

          // Execute all reactions in order
          for (const userAreaReaction of ua.reactions) {
            const reaction = this.reactions[userAreaReaction.reaction.name];
            if (!reaction) {
              this.logger.warn(`Reaction not found: ${userAreaReaction.reaction.name}`);
              continue;
            }
            await reaction.execute(userAreaReaction.reactionConfig, ua);
            this.logger.debug(`Executed reaction: ${userAreaReaction.reaction.name}`);
          }

          await this.prisma.userArea.update({
            where: { id: ua.id },
            data: {
              lastTriggered: new Date(),
              triggerCount: { increment: 1 },
              errorLog: null,
            },
          });

          this.logger.log(`Triggered area "${ua.name}" for user ${ua.userId}`);
        } else {
          this.logger.debug(`UserArea ${ua.id} not triggered yet`);
        }
      } catch (error) {
        await this.prisma.userArea.update({
          where: { id: ua.id },
          data: {
            errorLog: error instanceof Error ? error.message : String(error),
          },
        });

        this.logger.error(
          `Error processing area ${ua.id}: ${error}`,
          error instanceof Error ? error.stack : ""
        );
      }
    }
  }

  async processArea(userArea: any, eventData?: any): Promise<void> {
    if (!userArea.active) {
      this.logger.debug(`UserArea ${userArea.id} is not active`);
      return;
    }

    const action = this.actions[userArea.action.name];

    if (!action) {
      this.logger.warn(`Action not found for UserArea ${userArea.id}`);
      return;
    }

    try {
      this.logger.debug(`Processing webhook event for UserArea ${userArea.id}`);

      // For webhook-triggered areas, execute all reactions
      for (const userAreaReaction of userArea.reactions || []) {
        const reaction = this.reactions[userAreaReaction.reaction.name];
        if (!reaction) {
          this.logger.warn(`Reaction not found: ${userAreaReaction.reaction.name}`);
          continue;
        }
        await reaction.execute(userAreaReaction.reactionConfig, userArea);
        this.logger.debug(`Executed reaction: ${userAreaReaction.reaction.name}`);
      }

      await this.prisma.userArea.update({
        where: { id: userArea.id },
        data: {
          lastTriggered: new Date(),
          triggerCount: { increment: 1 },
          errorLog: null,
        },
      });

      this.logger.log(`Triggered area "${userArea.name}" for user ${userArea.userId}`);
    } catch (error) {
      await this.prisma.userArea.update({
        where: { id: userArea.id },
        data: {
          errorLog: error instanceof Error ? error.message : String(error),
        },
      });

      this.logger.error(
        `Error processing area ${userArea.id}: ${error}`,
        error instanceof Error ? error.stack : ""
      );
      throw error;
    }
  }

  async create_user_area(payload: {
    name?: string;
    description?: string;
    userId: number;
    actionConfig?: any;
    actionId: number;
    reactions: Array<{
      reactionId: number;
      reactionConfig?: any;
    }>;
  }) {
    return this.prisma.$transaction(async (tx) => {
      if (!payload.actionId || !payload.reactions?.length) {
        throw new Error("Missing actionId or reactions");
      }

      const action = await tx.action.findUnique({
        where: { id: payload.actionId },
      });

      if (!action) {
        throw new Error(`Action ${payload.actionId} not found`);
      }

      const userArea = await tx.userArea.create({
        data: {
          name: payload.name ?? "Unnamed",
          description: payload.description ?? null,
          userId: payload.userId,
          actionId: payload.actionId,
          actionConfig: payload.actionConfig ?? {},
          reactions: {
            create: payload.reactions.map((r, index) => ({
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

      if (action.triggerType === TriggerType.WEBHOOK) {
        const actionInstance = this.actions[action.name];
        try {
          await actionInstance.check(userArea.actionConfig, userArea);
        } catch (err) {
          throw new Error(`Webhook creation failed: ${(err as Error).message}`);
        }
      }

      return userArea;
    });
  }

  async create_user_area_from_template(payload: {
    name?: string;
    description?: string;
    userId: number;
    areaId: number;
    actionConfig?: any;
    reactionConfig?: any;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const template = await tx.area.findUnique({
        where: { id: payload.areaId },
        include: { action: true, reaction: true },
      });

      if (!template) {
        throw new Error(`Template ${payload.areaId} not found`);
      }

      const userArea = await tx.userArea.create({
        data: {
          name: payload.name ?? template.name ?? "Unnamed",
          description: payload.description ?? template.description ?? null,
          userId: payload.userId,
          actionId: template.actionId,
          actionConfig: payload.actionConfig ?? {},
          reactions: {
            create: [{
              reactionId: template.reactionId,
              reactionConfig: payload.reactionConfig ?? {},
              order: 0,
            }],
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

      // Increment template usage count
      await tx.area.update({
        where: { id: payload.areaId },
        data: { nb_users: { increment: 1 } },
      });

      if (template.action.triggerType === TriggerType.WEBHOOK) {
        const actionInstance = this.actions[template.action.name];
        try {
          await actionInstance.check(userArea.actionConfig, userArea);
        } catch (err) {
          throw new Error(`Webhook creation failed: ${(err as Error).message}`);
        }
      }

      return userArea;
    });
  }

  async get_services(): Promise<ServiceDto[]> {
    const services = await this.prisma.service.findMany({
      include: { action: true, reaction: true },
    });

    return services.map((s) => ({
      id: s.id,
      name: s.name,
      icon: s.icon || undefined,
      color: s.color || undefined,
      requiresOAuth: s.requiresOAuth,
      action: s.action.map((a) => ({
        id: a.id,
        name: a.name,
        displayName: a.displayName,
        description: a.description,
        serviceName: s.name,
        scope: a.scope,
        parameters: a.parameters as unknown as AreaParameterDto[],
      })) as ActionDto[],
      reaction: s.reaction.map((r) => ({
        id: r.id,
        name: r.name,
        displayName: r.displayName,
        description: r.description,
        serviceName: s.name,
        scope: r.scope,
        parameters: r.parameters as unknown as AreaParameterDto[],
      })) as ReactionDto[],
    }));
  }

  get_actions_dict(): Record<string, IAction> {
    return this.actions;
  }

  get_reactions_dict(): Record<string, IReaction> {
    return this.reactions;
  }

  async get_actions(): Promise<ActionDto[]> {
    const actions = await this.prisma.action.findMany({
      include: { service: true },
    });
    return actions.map((a) => ({
      id: a.id,
      name: a.name,
      displayName: a.displayName,
      description: a.description,
      serviceName: a.service.name,
      scope: a.scope,
      parameters: a.parameters as unknown as AreaParameterDto[],
    }));
  }

  async get_reactions(): Promise<ReactionDto[]> {
    const reactions = await this.prisma.reaction.findMany({
      include: { service: true },
    });
    return reactions.map((r) => ({
      id: r.id,
      name: r.name,
      displayName: r.displayName,
      description: r.description,
      serviceName: r.service.name,
      scope: r.scope,
      parameters: r.parameters as unknown as AreaParameterDto[],
    }));
  }

  async get_areas(): Promise<any[]> {
    // Only return templates (pre-configured applets), not user-generated combinations
    const areas = await this.prisma.area.findMany({
      where: { isTemplate: true },
      include: {
        action: { include: { service: true } },
        reaction: { include: { service: true } },
      },
    });
    return areas.map((a) => ({
      id: a.id,
      action: a.action,
      reaction: a.reaction,
      nb_users: a.nb_users,
      name: a.name || `${a.action.displayName} -> ${a.reaction.displayName}`,
      description: a.description || `When ${a.action.description.toLowerCase()}, then ${a.reaction.description.toLowerCase()}`,
    }));
  }

  async create_template(payload: { name: string; description: string; actionId: number; reactionId: number }) {
    return this.prisma.area.upsert({
      where: {
        actionId_reactionId: {
          actionId: payload.actionId,
          reactionId: payload.reactionId,
        },
      },
      update: {
        name: payload.name,
        description: payload.description,
        isTemplate: true,
      },
      create: {
        name: payload.name,
        description: payload.description,
        actionId: payload.actionId,
        reactionId: payload.reactionId,
        isTemplate: true,
      },
      include: {
        action: { include: { service: true } },
        reaction: { include: { service: true } },
      },
    });
  }

  async get_actions_by_service(serviceId: number): Promise<ActionDto[]> {
    const actions = await this.prisma.action.findMany({
      where: { serviceId },
      include: { service: true },
    });
    return actions.map((a) => ({
      id: a.id,
      name: a.name,
      displayName: a.displayName,
      description: a.description,
      serviceName: a.service.name,
      scope: a.scope,
      parameters: a.parameters as unknown as AreaParameterDto[],
    }));
  }

  async get_reactions_by_service(serviceId: number) {
    const reactions = await this.prisma.reaction.findMany({
      where: { serviceId },
      include: { service: true },
    });
    return reactions.map((r) => ({
      id: r.id,
      name: r.name,
      displayName: r.displayName,
      description: r.description,
      serviceName: r.service.name,
      scope: r.scope,
      parameters: r.parameters as unknown as AreaParameterDto[],
    }));
  }

  async get_all_services_with_actions_reactions() {
    const services = await this.prisma.service.findMany({
      include: {
        action: true,
        reaction: true,
      },
    });

    return services.map((service) => ({
      name: service.name,
      actions: service.action.map((action) => ({
        name: action.name,
        description: action.description,
      })),
      reactions: service.reaction.map((reaction) => ({
        name: reaction.name,
        description: reaction.description,
      })),
    }));
  }
}
