# Contributing to the Project

Thank you for your interest in contributing! This guide will help you understand the project architecture and walk you through adding new services, actions, reactions, and webhooks.

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Project Structure Overview](#project-structure-overview)
3. [Adding Actions](#adding-actions)
4. [Adding Reactions](#adding-reactions)
5. [Webhooks Manager](#webhooks-manager)
6. [Code Style Guidelines](#code-style-guidelines)
7. [Submitting Your Contribution](#submitting-your-contribution)

---

## Getting Started

### Prerequisites

- Node.js (v22.20 or higher) with Nestjs
- npm or yarn
- PostgreSQL database
- Basic understanding of NestJS and OAuth 2.0

## Project Structure Overview

Understanding the project architecture:

```
src/
├── prisma/
    └── schema.prisma   # Database schema
├── oauth/              # OAuth service integrations
│   ├── google/
│   ├── unsplash/
│   ├── twitch/
│   └── ...
├── actions/            # all actions
├── reactions/          # all reactions
├── webhooks/           # Real-time event handlers
├── db/
│   └── prisma.service.ts  # Prisma
└── base-service.ts     # Common service base class
```

### Key Concepts

- **Services**: Handle OAuth authentication and API calls for external platforms
- **Actions**: Triggers that start automated workflows (e.g., "new email received")
- **Reactions**: Responses executed when actions trigger (e.g., "send a notification")
- **Webhooks**: Real-time event listeners for push-based updates

### Service Pattern

All services follow this consistent pattern:

- `ServiceNameService` → OAuth handling + API interactions
- `ServiceNameController` → HTTP routes (`/auth`, `/auth/callback`)
- `ServiceNameModule` → Dependency injection container

---

## Adding Services

Services handle OAuth authentication for external platforms. Each service integrates with the AREA system to enable actions and reactions.

### Step 1: Create OAuth Service Class

Create `src/auth/oauth/myservice.service.ts`:

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OauthProviders } from '@prisma/client';
import axios from 'axios';
import * as querystring from 'querystring';
import { BaseService } from '../base-service';
import { PrismaService } from 'src/db/prisma.service';
import { OauthService } from './oauth.service';

@Injectable()
export class MyServiceService extends BaseService {
  protected readonly logger = new Logger(MyServiceService.name);
  public readonly provider = OauthProviders.MYSERVICE;
  protected readonly clientId: string;
  protected readonly clientSecret: string;
  private readonly oAuthApi = 'https://myservice.com/oauth/authorize';
  protected readonly tokenEndpoint = 'https://myservice.com/oauth/token';
  private readonly queryParams: Record<string, any>;

  constructor(
    private readonly oauthService: OauthService,
    private readonly configService: ConfigService,
    protected readonly prisma: PrismaService,
  ) {
    super(prisma);
    this.clientId = configService.get('MYSERVICE_CLIENT_ID')!;
    this.clientSecret = configService.get('MYSERVICE_CLIENT_SECRET')!;
    this.queryParams = {
      client_id: this.clientId,
      redirect_uri: `${configService.get('VITE_BACKEND_ADDRESS')}/myservice/auth/callback`,
    };
  }

  // For an account with oauth connection
  getAuthUrl() {
    const params = {
      ...this.queryParams,
      response_type: 'code',
      scope: 'email profile',
      state: 'login',
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  // To be able to create areas with the service
  async getServiceAuthUrl(userId?: number) {
    // Fetch all scopes required by actions and reactions
    const service = await this.prisma.service.findUnique({
      where: { name: 'myservice' },
      include: { action: true, reaction: true },
    });

    if (!service) throw new Error('Service myservice not found');

    const actionScopes = service.action.flatMap((a) => a.scope || []);
    const reactionScopes = service.reaction.flatMap((r) => r.scope || []);
    const allScopes = Array.from(new Set([...actionScopes, ...reactionScopes]));

    const params = {
      ...this.queryParams,
      response_type: 'code',
      scope: allScopes.join(' '),
      state: userId ? `service:${userId}` : 'service',
    };
    return `${this.oAuthApi}?${querystring.stringify(params)}`;
  }

  async handleCallback(code: string, state: string, userId?: number) {
    try {
      // Exchange code for tokens
      const tokenResponse = await axios.post(
        this.tokenEndpoint,
        querystring.stringify({
          ...this.queryParams,
          client_secret: this.clientSecret,
          grant_type: 'authorization_code',
          code,
        }),
        {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      const tokenData = tokenResponse.data;

      // Get user profile
      const profileResponse = await axios.get('https://myservice.com/api/user', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      const userData = profileResponse.data;

      if (state === 'login') {
        // First-time login
        return await this.oauthService.createOrUpdateUser(
          this.provider,
          userData,
          tokenData,
        );
      }

      if (state?.startsWith('service')) {
        // Connecting service to existing account
        if (!userId) throw new Error('User ID is required for service connection');

        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user) throw new Error(`No user found with ID ${userId}`);

        const service = await this.prisma.service.findUnique({
          where: { name: 'myservice' },
        });
        if (!service) throw new Error(`No service found with name "myservice"`);

        await this.oauthService.storeServiceData(
          this.provider,
          user.id,
          service.id,
          String(userData.id || userData.sub),
          tokenData
        );

        this.logger.log(
          `[${this.provider}] Service connected for user ${user.email}`
        );
      }
    } catch (error) {
      this.logger.error(`[${this.provider}] OAuth Error:`, error);
      throw error;
    }
  }
}
```

### Step 2: Register Service in Module

Add your service to `src/auth/oauth/oauth.module.ts` in the providers array.

### Step 3: Create OAuth Controller

Create `src/auth/controller/myservice.controller.ts` to handle callback routes:

```typescript
import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { MyServiceService } from '../oauth/myservice.service';
import { JwtAuthGuard } from '../jwt-auth.guard';

@Controller('myservice/auth')
export class MyServiceController {
  constructor(private readonly myserviceService: MyServiceService) {}

  @Get('url')
  getAuthUrl(@Query('userId') userId?: string) {
    return { url: this.myserviceService.getAuthUrl() };
  }

  @Get('service-url')
  @UseGuards(JwtAuthGuard)
  getServiceAuthUrl(@Req() req: any) {
    return {
      url: this.myserviceService.getServiceAuthUrl(req.user.id)
    };
  }

  @Get('callback')
  async handleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('userId') userId?: string,
  ) {
    return await this.myserviceService.handleCallback(
      code,
      state,
      userId ? parseInt(userId) : undefined
    );
  }
}
```

### Step 4: Update Prisma Schema

Add your service to `prisma/schema.prisma`:

```prisma
enum OauthProviders {
  GOOGLE
  MYSERVICE  // Add this
  // ... other providers
}
```

Then run your actions and reactions with this service - they will automatically trigger the migration when you start the project with Docker.

### Step 5: Environment Variables

Add to `.env`:
```
MYSERVICE_CLIENT_ID=your_client_id
MYSERVICE_CLIENT_SECRET=your_client_secret
```

### Step 6: Automatic Service Registration

The service will be automatically added to the database when you create the first action or reaction that uses it.
When you start the project with Docker using `docker-compose up`, the Prisma migrations run automatically and create the database entry for your new service.

**No manual SQL inserts needed** - the system auto-registers services based on what actions and reactions reference them.

---

## Adding Actions

Actions are triggers that detect when something happens and start a workflow. Actions can be either CRON-based (polling) or WEBHOOK-based (push notifications).

### Step 1: Choose Trigger Type

- **CRON**: Polls the API periodically (every minute) to check for changes
- **WEBHOOK**: Receives push notifications from the service when events occur

### Step 2: Create Action File

Create `src/area/actions/myservice-new-item.action.ts`:

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { IAction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, TriggerType, UserArea } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class MyServiceNewItemAction implements IAction {
  name = 'myservice_new_item';
  displayName = 'New Item Created';
  description = 'Triggers when a new item is created in MyService';
  serviceName = 'myservice';
  triggerType = TriggerType.CRON; // or TriggerType.WEBHOOK
  scope = ['https://api.myservice.com/read'];
  parameters: AreaParameter[] = [];

  private readonly logger = new Logger(MyServiceNewItemAction.name);
  private readonly TIME_WINDOW_MINUTES = 2;

  constructor(private readonly prisma: PrismaService) {}

  async check(
    config: Record<string, any>,
    userArea: UserArea
  ): Promise<boolean> {
    const now = new Date();

    // Get OAuth token
    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.MYSERVICE },
    });

    if (!serviceData) {
      this.logger.warn(`No service connected for user ${userArea.userId}`);
      return false;
    }

    try {
      const twoMinutesAgo = new Date(now.getTime() - this.TIME_WINDOW_MINUTES * 60 * 1000);

      // Call API to get recent items
      const response = await axios.get(
        'https://api.myservice.com/items',
        {
          params: {
            createdAfter: twoMinutesAgo.toISOString(),
            limit: 10,
          },
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
          },
        }
      );

      const items = response.data.items || [];

      if (items.length > 0) {
        const mostRecentItemId = items[0].id;
        const lastItemId = config.lastItemId;

        // First run - initialize without triggering
        if (!lastItemId) {
          this.logger.log(`First run - triggering for ${items.length} existing item(s)`);
          await this.prisma.userArea.update({
            where: { id: userArea.id },
            data: {
              actionConfig: {
                ...config,
                lastItemId: mostRecentItemId,
              },
            },
          });
          return true;
        }

        // Check for duplicates
        if (mostRecentItemId === lastItemId) {
          return false;
        }

        // New item found - trigger!
        await this.prisma.userArea.update({
          where: { id: userArea.id },
          data: {
            actionConfig: {
              ...config,
              lastItemId: mostRecentItemId,
            },
          },
        });

        return true;
      }

      return false;
    } catch (error) {
      this.logger.error(`Failed to check items: ${error.message}`);
      return false;
    }
  }
}
```

### Step 3: Action Auto-Loading

Actions are automatically discovered and loaded by the system. Simply ensure your action file:
- Is located in `src/area/actions/` directory
- Has the `@Injectable()` decorator
- Implements the `IAction` interface
- Ends with `.action.ts` filename

The system will automatically register and make it available without any manual registration needed.

### Action Parameters

Actions can define parameters that users configure when setting up the action. These parameters allow customization of the action's behavior.

```typescript
parameters: AreaParameter[] = [
  {
    name: 'folder_id',
    type: 'string',
    required: false,
    description: 'The folder to monitor (leave empty for all folders)',
    default: '',
  },
  {
    name: 'file_type',
    type: 'select',
    required: false,
    description: 'Filter by file type',
    options: ['all', 'document', 'image', 'video'],
    default: 'all',
  },
];
```

**Parameter Types:**
- `string`: Text input field
- `number`: Numeric input field
- `boolean`: Checkbox or toggle
- `select`: Dropdown with predefined options

**Parameter Properties:**
- `name`: The parameter identifier (used in config)
- `type`: The input type
- `required`: Whether the parameter must be provided
- `description`: Help text shown to users
- `default`: Default value if not provided
- `options`: Available choices (for `select` type)

Most actions don't need parameters as they monitor all events for a service.

---

## Adding Reactions

Reactions are executed in response to actions triggering. They perform an action on a service (e.g., send a message, create a file).

### Step 1: Create Reaction File

Create `src/area/reactions/myservice-send-notification.reaction.ts`:

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { IReaction, AreaParameter } from '../interfaces';
import { PrismaService } from '../../db/prisma.service';
import { OauthProviders, UserArea } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class MyServiceSendNotificationReaction implements IReaction {
  name = 'myservice_send_notification';
  displayName = 'Send Notification';
  description = 'Sends a notification in MyService';
  serviceName = 'myservice';
  scope = ['https://api.myservice.com/write'];

  parameters: AreaParameter[] = [
    {
      name: 'message',
      type: 'string',
      required: true,
      description: 'The message to send',
    },
    {
      name: 'channel',
      type: 'string',
      required: false,
      description: 'The channel to send to (optional)',
      default: 'general',
    },
  ];

  private readonly logger = new Logger(MyServiceSendNotificationReaction.name);

  constructor(private readonly prisma: PrismaService) {}

  async execute(
    config: Record<string, any>,
    userArea: UserArea
  ): Promise<void> {
    // Get OAuth token
    const serviceData = await this.prisma.serviceData.findFirst({
      where: { userId: userArea.userId, provider: OauthProviders.MYSERVICE },
    });

    if (!serviceData) {
      this.logger.warn(`No service connected for user ${userArea.userId}`);
      throw new Error('Service not connected');
    }

    // Validate required parameters
    const message = config.message;
    if (!message) {
      this.logger.error('Missing required parameter: message');
      throw new Error('Message is required');
    }

    const channel = config.channel || 'general';

    try {
      // Call API to send notification
      await axios.post(
        'https://api.myservice.com/notifications',
        {
          message,
          channel,
          timestamp: new Date().toISOString(),
        },
        {
          headers: {
            Authorization: `Bearer ${serviceData.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      this.logger.log(
        `Notification sent to ${channel} for user ${userArea.userId}`
      );
    } catch (error) {
      this.logger.error(`Failed to send notification: ${error.message}`);
      if (error.response) {
        this.logger.error(`API Response: ${JSON.stringify(error.response.data)}`);
      }
      throw error;
    }
  }
}
```

### Step 2: Reaction Auto-Loading

Reactions are automatically discovered and loaded by the system. Simply ensure your reaction file:
- Is located in `src/area/reactions/` directory
- Has the `@Injectable()` decorator
- Implements the `IReaction` interface
- Ends with `.reaction.ts` filename

The system will automatically register and make it available without any manual registration needed.

### Reaction Parameters

Reactions typically require parameters that define what action to take. These are configured by users when creating an applet.

```typescript
parameters: AreaParameter[] = [
  {
    name: 'message',
    type: 'string',
    required: true,
    description: 'The message to send',
  },
  {
    name: 'channel',
    type: 'string',
    required: false,
    description: 'The channel to send to (optional)',
    default: 'general',
  },
  {
    name: 'priority',
    type: 'select',
    required: false,
    description: 'Message priority level',
    options: ['low', 'normal', 'high'],
    default: 'normal',
  },
  {
    name: 'notify_users',
    type: 'boolean',
    required: false,
    description: 'Send notification to users',
    default: true,
  },
];
```

**Parameter Types:**
- `string`: Text input (messages, titles, URLs, etc.)
- `number`: Numeric values (counts, delays, etc.)
- `boolean`: True/false flags (enable/disable options)
- `select`: Dropdown choices (categories, priorities, etc.)

**Parameter Properties:**
- `name`: The parameter identifier used in config object
- `type`: The input type for the UI
- `required`: Whether users must provide a value
- `description`: Help text explaining the parameter's purpose
- `default`: Default value when not specified
- `options`: List of valid choices (required for `select` type)

**Accessing Parameters in Code:**

```typescript
async execute(config: Record<string, any>, userArea: UserArea): Promise<void> {
  // Access required parameters
  const message = config.message;

  // Access optional parameters with defaults
  const channel = config.channel || 'general';
  const priority = config.priority || 'normal';
  const notifyUsers = config.notify_users ?? true;

  // Validate required parameters
  if (!message) {
    throw new Error('Message is required');
  }

  // Use the parameters in your API call
  await this.sendMessage({ message, channel, priority, notifyUsers });
}
```

---

## Webhooks Manager

⚠️ **Note: Webhook functionality is currently under development and requires improvements before production use.**

Webhooks are designed to enable real-time, push-based updates instead of polling. However, the current webhook implementation has known issues and is not recommended for use at this time.

### Current Status

- **CRON-based actions**: ✅ Fully functional and recommended
- **WEBHOOK-based actions**: ⚠️ Under development, not production-ready

### For New Contributions

**Please use CRON-based actions** (`TriggerType.CRON`) for all new action implementations until the webhook system is stabilized. CRON actions:
- Poll APIs every minute to check for changes
- Are reliable and well-tested
- Follow established patterns (see existing Google Drive and Calendar actions)
- Work consistently across all services

### Future Webhook Support

Once the webhook infrastructure is improved, this section will be updated with:
- Webhook registration patterns
- Event handling guidelines
- Security and validation best practices
- Service-specific webhook configuration

If you're interested in helping improve the webhook system, please reach out to the maintainers.

---

## Code Style Guidelines

### General Principles

- Follow the existing code style and patterns
- Use TypeScript types and interfaces consistently
- Write self-documenting code with clear variable names
- Keep functions small and focused (single responsibility)

### Naming Conventions

- **Services**: `ServiceNameService`
- **Controllers**: `ServiceNameController`
- **Actions**: `NewItemAction`
- **Reactions**: `SendNotificationReaction`
- **Webhooks**: `ServiceNameWebhook`

### Error Handling

Always handle errors gracefully:

```typescript
try {
  await this.myService.makeApiCall(userId, endpoint);
} catch (error) {
  this.logger.error(`Failed to call API: ${error.message}`);
  throw new ServiceException('API call failed', error);
}
```

### Formatting

Use Prettier and ESLint.

---

## Testing Actions and Reactions

### Manual Testing

1. **Set up an applet**: Use the frontend to create an applet with your new action/reaction
2. **Trigger the action**: Perform the action in the external service
3. **Check logs**: Monitor server logs for debug messages
4. **Verify reaction**: Confirm the reaction executed correctly

### Testing Checklist

- [ ] Action correctly detects first run
- [ ] Action returns true when condition is met
- [ ] Action returns false when condition is not met
- [ ] Reaction accepts all parameter types
- [ ] Reaction validates required parameters
- [ ] Reaction handles API errors gracefully
- [ ] Error messages are logged with context

---

## Database Migrations

Migrations are handled automatically by Docker. When you start the project with `docker-compose up`, Prisma automatically applies any pending migrations to your development database.

**You don't need to manually create or commit migrations** - the schema changes are applied automatically when the containers start.

---

## Common Patterns & Examples

### Google Drive Actions
Reference implementations for CRON-based actions:
- `gdrive-new-file.action.ts` - Detects new files
- `gdrive-modified-file.action.ts` - Detects modified files
- `gdrive-new-delete.action.ts` - Detects deleted files

### First Run Pattern

Use the "first run" check when you need to access config values that don't exist yet. On initial setup, the config will only contain the parameters provided by the user. If you're tracking state (like `lastItemId`, `lastEventId`, etc.), check if it exists first:

```typescript
const lastItemId = config.lastItemId;

if (!lastItemId) {
  // First run - initialize tracking field without triggering
  // Store the current baseline and return true (to trigger once)
  await this.prismaService.userArea.update({
    where: { id: userArea.id },
    data: {
      actionConfig: {
        ...config,
        lastItemId: currentItemId
      }
    }
  });
  return true;
}
```

Only actions that track state need this pattern. Simple actions that just check current conditions don't need it.

---

## Troubleshooting

### Action not triggering

- Verify action file is in correct directory and ends with `.action.ts`
- Check that `triggerType = TriggerType.CRON` is set
- Verify OAuth token is valid in the database
- Check server logs for error messages
- Ensure `check()` method returns `true` when condition is met

### Reaction not executing

- Check that the reaction file ends with `.reaction.ts`
- Verify OAuth token is valid in the database and has required scopes
- Check that required parameters are provided
- Review server logs for error messages
- Ensure the reaction's `execute()` method completes without errors

### OAuth token expired

- The system automatically refreshes expired tokens
- If manual refresh is needed, check the service's OAuth controller
- Verify refresh token is stored in the database

### Action appears in wrong service

- Check the `serviceName` property matches the service name
- Ensure the service is registered in `OauthProviders` enum
- Verify action file is in correct directory

---

## Submitting Your Contribution

### Before Submitting

- [ ] Run all tests and ensure they pass
- [ ] Update documentation if needed
- [ ] Add database migrations if schema changed
- [ ] Test OAuth flow end-to-end
- [ ] Verify webhooks work correctly
- [ ] Run linter and fix any issues
- [ ] Add your service to the README

### Creating a Pull Request

1. **Create a feature branch**:
   ```bash
   git checkout -b feature/myservice-integration
   ```

2. **Commit your changes**:
   ```bash
   git add .
   git commit -m "feat: add MyService integration with actions and reactions"
   ```

3. **Push to your fork**:
   ```bash
   git push origin feature/myservice-integration
   ```

4. **Create Pull Request** with:
   - Clear description of changes
   - List of new actions and reactions
   - Testing steps
   - Screenshots (if UI changes)

### Commit Message Format

Follow conventional commits:

```
feat: add MyService OAuth integration
fix: resolve token refresh issue in MyService
docs: update contributing guide with webhook examples
test: add unit tests for NewItemAction
```

---

Thank you for contributing! 🎉
