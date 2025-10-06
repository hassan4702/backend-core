# Database Service

A comprehensive Data Access Layer (DAL) for the backend-core application, built with TypeScript, Knex.js, and PostgreSQL.

##  Structure

```
services/database/
├── src/
│   ├── schema_migrations/        # Database schema migrations
│   ├── entities/                 # TypeScript entity types
│   ├── repositories/             # Data access layer
│   ├── queries/                  # Complex queries
│   └── utils/                    # Utility functions
├── config/                       # Configuration files
├── scripts/                      # Maintenance scripts
├── docs/                         # Documentation
└── snapshots/                    # Database snapshots
```

##  Getting Started

### Quick Start

New to this service? Start here:

1. **[GETTING_STARTED.md](GETTING_STARTED.md)** - Complete setup guide (5 minutes)
2. **[ENV_SETUP.md](ENV_SETUP.md)** - Detailed environment configuration
3. **[VERIFICATION.md](VERIFICATION.md)** - Test all functionality
4. **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** - Quick lookup guide

### Prerequisites

- PostgreSQL 14+
- Node.js 18+
- pnpm

### Installation

```bash
cd services/database
pnpm install
```

### Configuration

1. Copy the environment template:
```bash
cp ENV_TEMPLATE.txt .env
```

2. Update the `.env` file with your database credentials:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=backend_core_dev
DB_USER=postgres
DB_PASSWORD=your_password
```

3. Create database:
```bash
psql -U postgres
CREATE DATABASE backend_core_dev;
\q
```

### Running Migrations

```bash
# Run all pending migrations
pnpm migrate:latest

# Rollback last migration
pnpm migrate:rollback

# Create a new migration
pnpm migrate:make migration_name
```

### Verify Setup

```bash
node scripts/health-check.js
```

##  Usage

### Using Repositories

```typescript
import { usersRepository, sessionsRepository } from '@backend-core/database';

// Create a user
const user = await usersRepository.create({
  email: 'user@example.com',
  passwordHash: 'hashed_password',
  firstName: 'John',
  lastName: 'Doe',
});

// Find a user by email
const foundUser = await usersRepository.findByEmail('user@example.com');

// Create a session
const session = await sessionsRepository.create({
  userId: user.id,
  tokenHash: 'hashed_token',
  expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
  ipAddress: '127.0.0.1',
  userAgent: 'Mozilla/5.0...',
});
```

### Using Transactions

```typescript
import { withTransaction, usersRepository, auditLogsRepository } from '@backend-core/database';

const result = await withTransaction(async (trx) => {
  // Create user
  const user = await usersRepository.create({
    email: 'user@example.com',
    passwordHash: 'hashed_password',
  }, trx);

  // Log the action
  await auditLogsRepository.log('USER_CREATED', {
    userId: user.id,
    ipAddress: '127.0.0.1',
  }, trx);

  return user;
});
```

### Pagination and Filtering

```typescript
import { usersRepository } from '@backend-core/database';

// Get paginated users
const result = await usersRepository.findPaginated({
  filters: [
    { field: 'is_active', operator: 'eq', value: true },
    { field: 'email_verified', operator: 'eq', value: true },
  ],
  sort: { field: 'created_at', order: 'desc' },
  pagination: { page: 1, limit: 20 },
});

console.log(result.data); // Array of users
console.log(result.pagination); // { page, limit, total, totalPages, hasNext, hasPrevious }
```

### Custom Queries

```typescript
import { authQueries } from '@backend-core/database';

// Get authentication statistics
const stats = await authQueries.getAuthStats();
console.log(stats); // { totalUsers, activeUsers, verifiedUsers, activeSessions }

// Get user login history
const history = await authQueries.getUserLoginHistory(userId, 10);
```

## ️ Database Schema

### Authentication Tables

- **users** - User accounts
- **sessions** - Active user sessions
- **email_verification_tokens** - Email verification tokens
- **password_reset_tokens** - Password reset tokens
- **audit_logs** - Security and compliance audit trail

See [docs/auth-schema.md](docs/auth-schema.md) for detailed schema documentation.

## ️ Available Scripts

```bash
# Migrations
pnpm migrate:latest      # Run all pending migrations
pnpm migrate:rollback    # Rollback last migration
pnpm migrate:make <name> # Create new migration

# Seeds
pnpm seed:run            # Run seed files

# Build
pnpm build              # Compile TypeScript to JavaScript

# Linting
pnpm lint               # Check code quality
pnpm format             # Format code
pnpm check              # Check and fix issues
```

##  API Documentation

### Base Repository Methods

All repositories inherit from `BaseRepository` and have these methods:

- `findById(id, trx?)` - Find record by ID
- `findByIds(ids, trx?)` - Find multiple records by IDs
- `findOne(criteria, trx?)` - Find single record by criteria
- `findAll(criteria?, trx?)` - Find all matching records
- `find(options, trx?)` - Find with filtering, sorting, and pagination
- `findPaginated(options, trx?)` - Find with pagination metadata
- `create(data, trx?)` - Create new record
- `createMany(data[], trx?)` - Create multiple records
- `updateById(id, data, trx?)` - Update record by ID
- `update(criteria, data, trx?)` - Update matching records
- `deleteById(id, trx?)` - Delete record by ID
- `delete(criteria, trx?)` - Delete matching records
- `count(criteria?, trx?)` - Count matching records
- `exists(criteria, trx?)` - Check if record exists

### Repository-Specific Methods

See individual repository files for specialized methods:

- **UsersRepository** - `findByEmail`, `markEmailVerified`, `deactivate`, etc.
- **SessionsRepository** - `findValidSession`, `revokeAllForUser`, etc.
- **EmailVerificationTokensRepository** - `findValidToken`, `markAsUsed`, etc.
- **PasswordResetTokensRepository** - `findValidToken`, `markAsUsed`, etc.
- **AuditLogsRepository** - `log`, `getUserStats`, `getRecent`, etc.

##  Security Best Practices

1. **Always use transactions** for operations that modify multiple tables
2. **Never expose password hashes** - use `PublicUser` type for API responses
3. **Validate tokens** - use `findValidToken` methods that check expiration
4. **Log security events** - use audit logs for compliance
5. **Clean up expired data** - regularly run cleanup tasks

##  Testing

```typescript
import { getDb, destroyDb } from '@backend-core/database';

beforeAll(async () => {
  // Setup test database
});

afterAll(async () => {
  await destroyDb(); // Clean up connection
});
```

##  License

Private - Backend Core Project

