# Database Service - Quick Reference

##  Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Configure database
cp services/database/.env.example services/database/.env
# Edit .env with your database credentials

# 3. Run migrations
pnpm db:migrate

# 4. Verify
cd services/database && node scripts/health-check.js
```

##  Import Everything

```typescript
import {
  // Repositories
  usersRepository,
  sessionsRepository,
  emailVerificationTokensRepository,
  passwordResetTokensRepository,
  auditLogsRepository,
  
  // Entities & Types
  User, CreateUserInput, UpdateUserInput, PublicUser,
  Session, CreateSessionInput, UpdateSessionInput,
  EmailVerificationToken, CreateEmailVerificationTokenInput,
  PasswordResetToken, CreatePasswordResetTokenInput,
  AuditLog, CreateAuditLogInput, AuditAction,
  
  // Utilities
  getDb, destroyDb, checkDbHealth,
  withTransaction, executeInTransaction, withSavepoint,
  applyPagination, applySort, applyFilters, getPaginatedResults,
  
  // Queries
  authQueries,
  
  // Config
  databaseConfig, knexConfig,
} from '@backend-core/database';
```

##  Common Operations

### Create User

```typescript
const user = await usersRepository.create({
  email: 'user@example.com',
  passwordHash: 'hashed_password',
  firstName: 'John',
  lastName: 'Doe',
});
```

### Find User

```typescript
const user = await usersRepository.findByEmail('user@example.com');
const userById = await usersRepository.findById(userId);
```

### Create Session

```typescript
const session = await sessionsRepository.create({
  userId: user.id,
  tokenHash: 'token_hash',
  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  ipAddress: '127.0.0.1',
  userAgent: 'Mozilla/5.0...',
});
```

### Validate Session

```typescript
const session = await sessionsRepository.findValidSession(tokenHash);
if (!session) {
  throw new Error('Invalid session');
}
```

### With Transaction

```typescript
await withTransaction(async (trx) => {
  const user = await usersRepository.create(userData, trx);
  await auditLogsRepository.log('USER_CREATED', { userId: user.id }, trx);
  return user;
});
```

### Pagination

```typescript
const result = await usersRepository.findPaginated({
  filters: [{ field: 'is_active', operator: 'eq', value: true }],
  sort: { field: 'created_at', order: 'desc' },
  pagination: { page: 1, limit: 20 },
});

console.log(result.data); // User[]
console.log(result.pagination); // { page, limit, total, totalPages, hasNext, hasPrevious }
```

### Audit Logging

```typescript
await auditLogsRepository.log(AuditAction.USER_LOGIN, {
  userId: user.id,
  ipAddress: '127.0.0.1',
  userAgent: 'Mozilla/5.0...',
  metadata: { source: 'web' },
});
```

## ️ Repository Methods

All repositories have these methods:

| Method | Description |
|--------|-------------|
| `findById(id, trx?)` | Find by ID |
| `findByIds(ids, trx?)` | Find multiple by IDs |
| `findOne(criteria, trx?)` | Find single record |
| `findAll(criteria?, trx?)` | Find all records |
| `find(options, trx?)` | Find with filters/sort/pagination |
| `findPaginated(options, trx?)` | Find with pagination metadata |
| `create(data, trx?)` | Create record |
| `createMany(data[], trx?)` | Create multiple records |
| `updateById(id, data, trx?)` | Update by ID |
| `update(criteria, data, trx?)` | Update by criteria |
| `deleteById(id, trx?)` | Delete by ID |
| `delete(criteria, trx?)` | Delete by criteria |
| `count(criteria?, trx?)` | Count records |
| `exists(criteria, trx?)` | Check existence |

##  Users Repository Extras

```typescript
await usersRepository.findByEmail(email);
await usersRepository.findPublicById(id); // Without password hash
await usersRepository.isEmailTaken(email, excludeUserId?);
await usersRepository.markEmailVerified(userId);
await usersRepository.updateLastLogin(userId);
await usersRepository.deactivate(userId);
await usersRepository.activate(userId);
```

##  Sessions Repository Extras

```typescript
await sessionsRepository.findByTokenHash(tokenHash);
await sessionsRepository.findValidSession(tokenHash);
await sessionsRepository.findWithUser(tokenHash);
await sessionsRepository.findActiveByUserId(userId);
await sessionsRepository.updateLastActivity(sessionId);
await sessionsRepository.revoke(sessionId);
await sessionsRepository.revokeAllForUser(userId);
await sessionsRepository.revokeAllExcept(userId, currentSessionId);
await sessionsRepository.deleteExpired();
await sessionsRepository.deleteInactiveOlderThan(days);
```

##  Token Repositories Extras

```typescript
// Email Verification Tokens
await emailVerificationTokensRepository.findByToken(token);
await emailVerificationTokensRepository.findValidToken(token);
await emailVerificationTokensRepository.markAsUsed(tokenId);
await emailVerificationTokensRepository.markAsUsedByToken(token);
await emailVerificationTokensRepository.deleteExpired();
await emailVerificationTokensRepository.deleteUnusedForUser(userId);

// Password Reset Tokens (same methods)
await passwordResetTokensRepository.findByToken(token);
await passwordResetTokensRepository.findValidToken(token);
await passwordResetTokensRepository.markAsUsed(tokenId);
// ... etc
```

##  Audit Logs Repository Extras

```typescript
await auditLogsRepository.findByUserId(userId, pagination);
await auditLogsRepository.findByAction(action, pagination);
await auditLogsRepository.findByResource(resource, pagination);
await auditLogsRepository.findByDateRange(startDate, endDate, pagination);
await auditLogsRepository.log(action, options);
await auditLogsRepository.getUserStats(userId);
await auditLogsRepository.getRecent(limit);
await auditLogsRepository.deleteOlderThan(days);
```

##  Complex Queries

```typescript
// Auth statistics
const stats = await authQueries.getAuthStats();
// { totalUsers, activeUsers, verifiedUsers, activeSessions }

// User with session count
const userWithSessions = await authQueries.getUserWithSessionCount(userId);

// Login history
const history = await authQueries.getUserLoginHistory(userId, 10);

// Failed login attempts
const attempts = await authQueries.getFailedLoginAttempts(userId, 30);
```

##  Filter Operators

```typescript
type FilterOperator = 
  | 'eq'      // equal
  | 'ne'      // not equal
  | 'gt'      // greater than
  | 'gte'     // greater than or equal
  | 'lt'      // less than
  | 'lte'     // less than or equal
  | 'like'    // like pattern
  | 'ilike'   // case-insensitive like
  | 'in'      // in array
  | 'notIn'   // not in array
  | 'isNull'  // is null
  | 'notNull' // is not null
```

##  Audit Actions

```typescript
enum AuditAction {
  USER_CREATED, USER_UPDATED, USER_DELETED,
  USER_LOGIN, USER_LOGOUT, USER_LOGIN_FAILED,
  EMAIL_VERIFICATION_REQUESTED, EMAIL_VERIFIED, EMAIL_VERIFICATION_FAILED,
  PASSWORD_RESET_REQUESTED, PASSWORD_RESET, PASSWORD_CHANGED, PASSWORD_RESET_FAILED,
  SESSION_CREATED, SESSION_EXPIRED, SESSION_REVOKED,
}
```

## ️ CLI Commands

```bash
# From project root
pnpm db:migrate      # Run migrations
pnpm db:rollback     # Rollback migration
pnpm db:seed         # Run seeds
pnpm db:build        # Build TypeScript

# From database directory
pnpm migrate:latest
pnpm migrate:rollback
pnpm migrate:make <name>
pnpm seed:run
pnpm build
```

##  Testing Pattern

```typescript
import { getDb, destroyDb } from '@backend-core/database';

beforeAll(async () => {
  await getDb().migrate.latest();
});

afterAll(async () => {
  await destroyDb();
});

beforeEach(async () => {
  await getDb()('users').del();
});
```

##  Security Checklist

-  Use `PublicUser` type (no password hash) for API responses
-  Always use transactions for multi-table operations
-  Validate tokens with `findValidToken` methods
-  Log security events with audit logs
-  Hash passwords before storing
-  Generate cryptographically secure tokens
-  Implement rate limiting based on failed attempts
-  Clean up expired sessions and tokens regularly

##  Full Documentation

- [README.md](README.md) - Complete documentation
- [USAGE.md](USAGE.md) - Detailed usage guide
- [docs/auth-schema.md](docs/auth-schema.md) - Schema documentation
- [examples/auth-workflow.example.ts](examples/auth-workflow.example.ts) - Working examples

