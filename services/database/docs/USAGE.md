# Database Service Usage Guide

Quick start guide for using the database service in your application.

## Installation

The database service is part of the monorepo. Install dependencies from the root:

```bash
pnpm install
```

## Setup

1. **Create PostgreSQL database:**

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE backend_core_dev;

# Exit psql
\q
```

2. **Configure environment variables:**

Create `services/database/.env`:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=backend_core_dev
DB_USER=postgres
DB_PASSWORD=your_password
DB_POOL_MIN=2
DB_POOL_MAX=10
NODE_ENV=development
```

3. **Run migrations:**

```bash
# From project root
pnpm db:migrate

# Or from database directory
cd services/database
pnpm migrate:latest
```

4. **Verify setup:**

```bash
cd services/database
node scripts/health-check.js
```

## Using in API Service

### 1. Add Database Dependency

In `services/api/package.json`:

```json
{
  "dependencies": {
    "@backend-core/database": "workspace:*"
  }
}
```

### 2. Import and Use Repositories

```typescript
// services/api/src/services/auth/auth.service.ts
import {
  usersRepository,
  sessionsRepository,
  emailVerificationTokensRepository,
  auditLogsRepository,
  withTransaction,
  AuditAction,
  type User,
  type Session,
} from '@backend-core/database';

export class AuthService {
  async register(email: string, password: string) {
    return withTransaction(async (trx) => {
      // Check if email exists
      const existingUser = await usersRepository.findByEmail(email, trx);
      if (existingUser) {
        throw new Error('Email already registered');
      }

      // Hash password (use bcrypt or argon2)
      const passwordHash = await hashPassword(password);

      // Create user
      const user = await usersRepository.create(
        {
          email,
          passwordHash,
          emailVerified: false,
          isActive: true,
        },
        trx
      );

      // Log the registration
      await auditLogsRepository.log(
        AuditAction.USER_CREATED,
        { userId: user.id },
        trx
      );

      return user;
    });
  }

  async login(email: string, password: string, ipAddress: string, userAgent: string) {
    return withTransaction(async (trx) => {
      // Find user
      const user = await usersRepository.findByEmail(email, trx);
      if (!user || !(await verifyPassword(password, user.passwordHash))) {
        await auditLogsRepository.log(
          AuditAction.USER_LOGIN_FAILED,
          { ipAddress, userAgent, metadata: { email } },
          trx
        );
        throw new Error('Invalid credentials');
      }

      // Create session
      const tokenHash = generateToken();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const session = await sessionsRepository.create(
        {
          userId: user.id,
          tokenHash,
          expiresAt,
          ipAddress,
          userAgent,
        },
        trx
      );

      // Update last login
      await usersRepository.updateLastLogin(user.id, trx);

      // Log success
      await auditLogsRepository.log(
        AuditAction.USER_LOGIN,
        { userId: user.id, ipAddress, userAgent },
        trx
      );

      return { user, session, token: tokenHash };
    });
  }

  async validateSession(token: string) {
    const session = await sessionsRepository.findValidSession(token);
    
    if (!session) {
      return null;
    }

    // Update last activity
    await sessionsRepository.updateLastActivity(session.id);

    // Get user
    const user = await usersRepository.findById(session.userId);
    
    return { session, user };
  }

  async logout(sessionId: string, userId: string) {
    await sessionsRepository.revoke(sessionId);
    await auditLogsRepository.log(AuditAction.USER_LOGOUT, { userId });
  }
}
```

### 3. Create Middleware for Authentication

```typescript
// services/api/src/middleware/auth.middleware.ts
import { sessionsRepository, usersRepository } from '@backend-core/database';
import type { Request, Response, NextFunction } from 'express';

export async function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    // Validate session
    const session = await sessionsRepository.findValidSession(token);
    
    if (!session) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    // Get user
    const user = await usersRepository.findById(session.userId);
    
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    // Update last activity
    await sessionsRepository.updateLastActivity(session.id);

    // Attach to request
    req.user = user;
    req.session = session;

    next();
  } catch (error) {
    return res.status(500).json({ error: 'Authentication failed' });
  }
}
```

## Common Patterns

### Pattern 1: Create with Audit Log

```typescript
import { withTransaction, usersRepository, auditLogsRepository } from '@backend-core/database';

const user = await withTransaction(async (trx) => {
  const newUser = await usersRepository.create(userData, trx);
  await auditLogsRepository.log('USER_CREATED', { userId: newUser.id }, trx);
  return newUser;
});
```

### Pattern 2: Update with Validation

```typescript
import { usersRepository } from '@backend-core/database';

async function updateUserEmail(userId: string, newEmail: string) {
  // Check if email is taken
  const isTaken = await usersRepository.isEmailTaken(newEmail, userId);
  
  if (isTaken) {
    throw new Error('Email already in use');
  }

  // Update
  return await usersRepository.updateById(userId, { email: newEmail });
}
```

### Pattern 3: Pagination

```typescript
import { usersRepository } from '@backend-core/database';

async function getUsers(page: number, limit: number) {
  return await usersRepository.findPaginated({
    filters: [
      { field: 'is_active', operator: 'eq', value: true }
    ],
    sort: { field: 'created_at', order: 'desc' },
    pagination: { page, limit },
  });
}
```

### Pattern 4: Complex Queries

```typescript
import { authQueries } from '@backend-core/database';

// Get authentication stats
const stats = await authQueries.getAuthStats();

// Get user login history
const history = await authQueries.getUserLoginHistory(userId, 10);

// Check for brute force attempts
const failedAttempts = await authQueries.getFailedLoginAttempts(userId, 30);
if (failedAttempts > 5) {
  throw new Error('Too many failed login attempts');
}
```

## Maintenance Tasks

### Cleanup Script

Create `services/database/scripts/cleanup.js`:

```javascript
import {
  sessionsRepository,
  emailVerificationTokensRepository,
  passwordResetTokensRepository,
  auditLogsRepository,
} from '../src/index.js';

async function cleanup() {
  console.log('Starting database cleanup...');

  // Delete expired sessions
  const expiredSessions = await sessionsRepository.deleteExpired();
  console.log(`Deleted ${expiredSessions} expired sessions`);

  // Delete old inactive sessions (30 days)
  const oldSessions = await sessionsRepository.deleteInactiveOlderThan(30);
  console.log(`Deleted ${oldSessions} old inactive sessions`);

  // Delete expired verification tokens
  const expiredTokens = await emailVerificationTokensRepository.deleteExpired();
  console.log(`Deleted ${expiredTokens} expired verification tokens`);

  // Delete used verification tokens (90 days)
  const usedTokens = await emailVerificationTokensRepository.deleteUsedOlderThan(90);
  console.log(`Deleted ${usedTokens} used verification tokens`);

  // Delete expired password reset tokens
  const expiredResets = await passwordResetTokensRepository.deleteExpired();
  console.log(`Deleted ${expiredResets} expired password reset tokens`);

  // Delete old audit logs (365 days)
  const oldLogs = await auditLogsRepository.deleteOlderThan(365);
  console.log(`Deleted ${oldLogs} old audit logs`);

  console.log('Cleanup completed!');
}

cleanup().catch(console.error);
```

Run periodically:

```bash
node services/database/scripts/cleanup.js
```

## Testing

```typescript
import {
  getDb,
  destroyDb,
  usersRepository,
} from '@backend-core/database';

describe('User Repository', () => {
  beforeAll(async () => {
    // Run migrations
    await getDb().migrate.latest();
  });

  afterAll(async () => {
    // Clean up
    await destroyDb();
  });

  beforeEach(async () => {
    // Clean tables
    await getDb()('users').del();
  });

  it('should create a user', async () => {
    const user = await usersRepository.create({
      email: 'test@example.com',
      passwordHash: 'hashed',
    });

    expect(user.id).toBeDefined();
    expect(user.email).toBe('test@example.com');
  });
});
```

## Best Practices

1. **Always use transactions** for multi-table operations
2. **Use audit logs** for security-sensitive actions
3. **Validate input** before database operations
4. **Use repository methods** instead of raw queries
5. **Handle errors properly** with try-catch blocks
6. **Clean up resources** with destroyDb() when done
7. **Use PublicUser type** for API responses (no password hash)
8. **Implement rate limiting** using audit logs
9. **Run cleanup tasks** regularly via cron
10. **Monitor session count** and revoke when needed

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| DB_HOST | Database host | localhost |
| DB_PORT | Database port | 5432 |
| DB_NAME | Database name | backend_core_dev |
| DB_USER | Database user | postgres |
| DB_PASSWORD | Database password | postgres |
| DB_POOL_MIN | Min pool connections | 2 |
| DB_POOL_MAX | Max pool connections | 10 |
| NODE_ENV | Environment | development |

## Troubleshooting

### Connection Issues

```bash
# Check if PostgreSQL is running
pg_isready -h localhost -p 5432

# Test connection
psql -h localhost -p 5432 -U postgres -d backend_core_dev

# Check database service
cd services/database
node scripts/health-check.js
```

### Migration Issues

```bash
# Check migration status
cd services/database
npx knex migrate:status --knexfile config/knexfile.js

# Rollback and rerun
pnpm migrate:rollback
pnpm migrate:latest
```

### TypeScript Issues

```bash
# Rebuild database service
cd services/database
pnpm build

# Install dependencies
pnpm install
```

