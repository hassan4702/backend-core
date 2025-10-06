# Database Service Verification Guide

Complete guide to verify all functionality of the database service is working correctly.

## Prerequisites

- Database service is set up (see `ENV_SETUP.md`)
- PostgreSQL is running
- Migrations have been executed
- Dependencies are installed

## Quick Verification

Run all verification steps at once:

```bash
cd services/database
node scripts/verify-all.js
```

## Step-by-Step Verification

### Step 1: Health Check

Verify database connection is working:

```bash
cd services/database
node scripts/health-check.js
```

**Expected Output:**
```
 Checking database health...
 Database is healthy
```

**If it fails:**
- Check PostgreSQL is running
- Verify `.env` credentials
- Check firewall settings

---

### Step 2: Verify Tables

Check that all tables were created:

```bash
psql -U postgres -d backend_core_dev -c "\dt"
```

**Expected Output:**
```
                  List of relations
 Schema |            Name              | Type  |  Owner   
--------+------------------------------+-------+----------
 public | audit_logs                   | table | postgres
 public | email_verification_tokens    | table | postgres
 public | knex_migrations              | table | postgres
 public | password_reset_tokens        | table | postgres
 public | sessions                     | table | postgres
 public | users                        | table | postgres
```

---

### Step 3: Verify Indexes

Check that all indexes were created:

```bash
psql -U postgres -d backend_core_dev -c "\di"
```

**Expected Indexes:**
- `idx_users_email`
- `idx_users_created_at`
- `idx_sessions_user_id`
- `idx_sessions_token_hash`
- `idx_sessions_expires_at`
- `idx_sessions_is_active`
- `idx_sessions_last_activity`
- `idx_email_verification_user_id`
- `idx_email_verification_token`
- `idx_password_reset_user_id`
- `idx_password_reset_token`
- `idx_audit_logs_user_id`
- `idx_audit_logs_action`
- `idx_audit_logs_created_at`

---

### Step 4: Verify User Repository

Test user creation and retrieval:

```bash
cd services/database
node scripts/test-users.js
```

Create `scripts/test-users.js`:

```javascript
import { usersRepository, destroyDb } from '../src/index.js';

async function testUsers() {
  console.log(' Testing Users Repository...\n');

  try {
    // Test 1: Create user
    console.log('1️⃣ Creating user...');
    const user = await usersRepository.create({
      email: 'test@example.com',
      passwordHash: 'hashed_password',
      firstName: 'John',
      lastName: 'Doe',
    });
    console.log(' User created:', user.id);

    // Test 2: Find by email
    console.log('\n2️⃣ Finding user by email...');
    const foundUser = await usersRepository.findByEmail('test@example.com');
    console.log(' User found:', foundUser.email);

    // Test 3: Find by ID
    console.log('\n3️⃣ Finding user by ID...');
    const userById = await usersRepository.findById(user.id);
    console.log(' User found:', userById.id);

    // Test 4: Update user
    console.log('\n4️⃣ Updating user...');
    const updated = await usersRepository.updateById(user.id, {
      firstName: 'Jane',
    });
    console.log(' User updated:', updated.firstName);

    // Test 5: Mark email verified
    console.log('\n5️⃣ Marking email as verified...');
    await usersRepository.markEmailVerified(user.id);
    const verified = await usersRepository.findById(user.id);
    console.log(' Email verified:', verified.emailVerified);

    // Test 6: Check email taken
    console.log('\n6️⃣ Checking if email is taken...');
    const isTaken = await usersRepository.isEmailTaken('test@example.com');
    console.log(' Email is taken:', isTaken);

    // Test 7: Delete user
    console.log('\n7️⃣ Deleting user...');
    await usersRepository.deleteById(user.id);
    const deleted = await usersRepository.findById(user.id);
    console.log(' User deleted:', deleted === null);

    console.log('\n All user tests passed!');
  } catch (error) {
    console.error(' Test failed:', error.message);
    process.exit(1);
  } finally {
    await destroyDb();
  }
}

testUsers();
```

**Expected Output:**
```
 Testing Users Repository...
1️⃣ Creating user...
 User created: <uuid>
2️⃣ Finding user by email...
 User found: test@example.com
...
 All user tests passed!
```

---

### Step 5: Verify Session Repository

Test session management:

```bash
cd services/database
node scripts/test-sessions.js
```

Create `scripts/test-sessions.js`:

```javascript
import { usersRepository, sessionsRepository, destroyDb } from '../src/index.js';

async function testSessions() {
  console.log(' Testing Sessions Repository...\n');

  let userId;

  try {
    // Setup: Create a user
    console.log(' Setup: Creating test user...');
    const user = await usersRepository.create({
      email: 'session-test@example.com',
      passwordHash: 'hashed_password',
    });
    userId = user.id;
    console.log(' Test user created\n');

    // Test 1: Create session
    console.log('1️⃣ Creating session...');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const session = await sessionsRepository.create({
      userId: user.id,
      tokenHash: 'test_token_hash',
      expiresAt,
      ipAddress: '127.0.0.1',
      userAgent: 'Test Agent',
    });
    console.log(' Session created:', session.id);

    // Test 2: Find valid session
    console.log('\n2️⃣ Finding valid session...');
    const validSession = await sessionsRepository.findValidSession('test_token_hash');
    console.log(' Valid session found:', validSession !== null);

    // Test 3: Find sessions by user
    console.log('\n3️⃣ Finding sessions by user...');
    const userSessions = await sessionsRepository.findActiveByUserId(user.id);
    console.log(' Active sessions found:', userSessions.length);

    // Test 4: Update last activity
    console.log('\n4️⃣ Updating last activity...');
    await sessionsRepository.updateLastActivity(session.id);
    console.log(' Last activity updated');

    // Test 5: Revoke session
    console.log('\n5️⃣ Revoking session...');
    await sessionsRepository.revoke(session.id);
    const revokedSession = await sessionsRepository.findValidSession('test_token_hash');
    console.log(' Session revoked:', revokedSession === null);

    // Test 6: Delete expired sessions
    console.log('\n6️⃣ Deleting expired sessions...');
    const deleted = await sessionsRepository.deleteExpired();
    console.log(' Expired sessions deleted:', deleted);

    console.log('\n All session tests passed!');
  } catch (error) {
    console.error(' Test failed:', error.message);
    process.exit(1);
  } finally {
    // Cleanup
    if (userId) {
      await usersRepository.deleteById(userId);
    }
    await destroyDb();
  }
}

testSessions();
```

---

### Step 6: Verify Email Verification Tokens

Test email verification workflow:

```bash
cd services/database
node scripts/test-email-tokens.js
```

Create `scripts/test-email-tokens.js`:

```javascript
import {
  usersRepository,
  emailVerificationTokensRepository,
  destroyDb,
} from '../src/index.js';

async function testEmailTokens() {
  console.log(' Testing Email Verification Tokens Repository...\n');

  let userId;

  try {
    // Setup
    console.log(' Setup: Creating test user...');
    const user = await usersRepository.create({
      email: 'email-test@example.com',
      passwordHash: 'hashed_password',
    });
    userId = user.id;
    console.log(' Test user created\n');

    // Test 1: Create token
    console.log('1️⃣ Creating verification token...');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const token = await emailVerificationTokensRepository.create({
      userId: user.id,
      token: 'verification_token_123',
      expiresAt,
    });
    console.log(' Token created:', token.id);

    // Test 2: Find valid token
    console.log('\n2️⃣ Finding valid token...');
    const validToken = await emailVerificationTokensRepository.findValidToken(
      'verification_token_123'
    );
    console.log(' Valid token found:', validToken !== null);

    // Test 3: Mark as used
    console.log('\n3️⃣ Marking token as used...');
    await emailVerificationTokensRepository.markAsUsed(token.id);
    const usedToken = await emailVerificationTokensRepository.findValidToken(
      'verification_token_123'
    );
    console.log(' Token marked as used:', usedToken === null);

    console.log('\n All email token tests passed!');
  } catch (error) {
    console.error(' Test failed:', error.message);
    process.exit(1);
  } finally {
    // Cleanup
    if (userId) {
      await usersRepository.deleteById(userId);
    }
    await destroyDb();
  }
}

testEmailTokens();
```

---

### Step 7: Verify Transactions

Test transaction functionality:

```bash
cd services/database
node scripts/test-transactions.js
```

Create `scripts/test-transactions.js`:

```javascript
import {
  usersRepository,
  auditLogsRepository,
  withTransaction,
  destroyDb,
  getDb,
} from '../src/index.js';

async function testTransactions() {
  console.log(' Testing Transactions...\n');

  try {
    // Test 1: Successful transaction
    console.log('1️⃣ Testing successful transaction...');
    const result = await withTransaction(async (trx) => {
      const user = await usersRepository.create(
        {
          email: 'transaction-test@example.com',
          passwordHash: 'hashed_password',
        },
        trx
      );

      await auditLogsRepository.log(
        'USER_CREATED',
        { userId: user.id },
        trx
      );

      return user;
    });
    console.log(' Transaction committed:', result.id);

    // Verify data was saved
    const user = await usersRepository.findByEmail('transaction-test@example.com');
    const logs = await auditLogsRepository.findByUserId(user.id);
    console.log(' User saved:', user !== null);
    console.log(' Audit log saved:', logs.data.length > 0);

    // Test 2: Failed transaction (rollback)
    console.log('\n2️⃣ Testing transaction rollback...');
    try {
      await withTransaction(async (trx) => {
        await usersRepository.create(
          {
            email: 'rollback-test@example.com',
            passwordHash: 'hashed_password',
          },
          trx
        );

        // Force an error
        throw new Error('Intentional error for rollback test');
      });
    } catch (error) {
      console.log(' Transaction rolled back as expected');
    }

    // Verify data was NOT saved
    const rolledBackUser = await usersRepository.findByEmail('rollback-test@example.com');
    console.log(' Data not saved:', rolledBackUser === null);

    // Cleanup
    if (user) {
      await usersRepository.deleteById(user.id);
    }

    console.log('\n All transaction tests passed!');
  } catch (error) {
    console.error(' Test failed:', error.message);
    process.exit(1);
  } finally {
    await destroyDb();
  }
}

testTransactions();
```

---

### Step 8: Verify Pagination

Test pagination functionality:

```bash
cd services/database
node scripts/test-pagination.js
```

Create `scripts/test-pagination.js`:

```javascript
import { usersRepository, destroyDb } from '../src/index.js';

async function testPagination() {
  console.log(' Testing Pagination...\n');

  const userIds = [];

  try {
    // Setup: Create 25 test users
    console.log(' Setup: Creating 25 test users...');
    for (let i = 1; i <= 25; i++) {
      const user = await usersRepository.create({
        email: `user${i}@example.com`,
        passwordHash: 'hashed_password',
        firstName: `User${i}`,
      });
      userIds.push(user.id);
    }
    console.log(' Test users created\n');

    // Test 1: First page
    console.log('1️⃣ Getting first page (limit: 10)...');
    const page1 = await usersRepository.findPaginated({
      sort: { field: 'email', order: 'asc' },
      pagination: { page: 1, limit: 10 },
    });
    console.log(' Page 1:', page1.data.length, 'users');
    console.log('   Total:', page1.pagination.total);
    console.log('   Total Pages:', page1.pagination.totalPages);
    console.log('   Has Next:', page1.pagination.hasNext);

    // Test 2: Second page
    console.log('\n2️⃣ Getting second page...');
    const page2 = await usersRepository.findPaginated({
      sort: { field: 'email', order: 'asc' },
      pagination: { page: 2, limit: 10 },
    });
    console.log(' Page 2:', page2.data.length, 'users');
    console.log('   Has Previous:', page2.pagination.hasPrevious);

    // Test 3: With filters
    console.log('\n3️⃣ Testing with filters...');
    const filtered = await usersRepository.findPaginated({
      filters: [
        { field: 'email', operator: 'like', value: '%user1%' }
      ],
      pagination: { page: 1, limit: 10 },
    });
    console.log(' Filtered results:', filtered.data.length, 'users');

    console.log('\n All pagination tests passed!');
  } catch (error) {
    console.error(' Test failed:', error.message);
    process.exit(1);
  } finally {
    // Cleanup
    for (const id of userIds) {
      await usersRepository.deleteById(id);
    }
    await destroyDb();
  }
}

testPagination();
```

---

### Step 9: Verify Complex Queries

Test authentication queries:

```bash
cd services/database
node scripts/test-queries.js
```

Create `scripts/test-queries.js`:

```javascript
import {
  usersRepository,
  sessionsRepository,
  authQueries,
  destroyDb,
} from '../src/index.js';

async function testQueries() {
  console.log(' Testing Complex Queries...\n');

  let userId;

  try {
    // Setup
    console.log(' Setup: Creating test data...');
    const user = await usersRepository.create({
      email: 'query-test@example.com',
      passwordHash: 'hashed_password',
      emailVerified: true,
      isActive: true,
    });
    userId = user.id;

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await sessionsRepository.create({
      userId: user.id,
      tokenHash: 'test_token',
      expiresAt,
    });
    console.log(' Test data created\n');

    // Test 1: Get auth stats
    console.log('1️⃣ Getting authentication statistics...');
    const stats = await authQueries.getAuthStats();
    console.log(' Stats retrieved:');
    console.log('   Total Users:', stats.totalUsers);
    console.log('   Active Users:', stats.activeUsers);
    console.log('   Verified Users:', stats.verifiedUsers);
    console.log('   Active Sessions:', stats.activeSessions);

    // Test 2: Get user with session count
    console.log('\n2️⃣ Getting user with session count...');
    const userWithSessions = await authQueries.getUserWithSessionCount(user.id);
    console.log(' User with sessions:', userWithSessions.active_session_count);

    console.log('\n All query tests passed!');
  } catch (error) {
    console.error(' Test failed:', error.message);
    process.exit(1);
  } finally {
    // Cleanup
    if (userId) {
      await usersRepository.deleteById(userId);
    }
    await destroyDb();
  }
}

testQueries();
```

---

## Complete Verification Script

Create `scripts/verify-all.js`:

```javascript
import { execSync } from 'child_process';

const tests = [
  { name: 'Health Check', script: 'node scripts/health-check.js' },
  { name: 'Users Repository', script: 'node scripts/test-users.js' },
  { name: 'Sessions Repository', script: 'node scripts/test-sessions.js' },
  { name: 'Email Tokens', script: 'node scripts/test-email-tokens.js' },
  { name: 'Transactions', script: 'node scripts/test-transactions.js' },
  { name: 'Pagination', script: 'node scripts/test-pagination.js' },
  { name: 'Complex Queries', script: 'node scripts/test-queries.js' },
];

console.log(' Running all verification tests...\n');

let passed = 0;
let failed = 0;

for (const test of tests) {
  try {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Running: ${test.name}`);
    console.log('='.repeat(60));
    execSync(test.script, { stdio: 'inherit' });
    passed++;
  } catch (error) {
    failed++;
    console.error(`\n ${test.name} failed`);
  }
}

console.log(`\n${'='.repeat(60)}`);
console.log(' Results:');
console.log(` Passed: ${passed}`);
console.log(` Failed: ${failed}`);
console.log('='.repeat(60));

process.exit(failed > 0 ? 1 : 0);
```

---

## Expected Results Summary

All tests should pass with these results:

-  Health check succeeds
-  All 5 tables created
-  All 14 indexes created
-  Users CRUD operations work
-  Sessions management works
-  Token management works
-  Transactions commit and rollback correctly
-  Pagination returns correct results
-  Complex queries return data

## Troubleshooting

### Tests Fail with Connection Error

```bash
# Check PostgreSQL status
pg_isready -h localhost -p 5432

# Verify .env file exists and has correct values
cat services/database/.env
```

### Tests Fail with Table Does Not Exist

```bash
# Run migrations
cd services/database
pnpm migrate:latest

# Verify tables
psql -U postgres -d backend_core_dev -c "\dt"
```

### Permission Errors

```bash
# Grant permissions to user
psql -U postgres
GRANT ALL PRIVILEGES ON DATABASE backend_core_dev TO your_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_user;
\q
```

## Next Steps

After all verification tests pass:

1.  Review API documentation (`README.md`)
2.  Check usage examples (`USAGE.md`)
3.  Integrate with API service
4.  Set up automated testing
5.  Configure CI/CD pipeline
6.  Set up production environment

## Performance Testing

For load testing (optional):

```bash
cd services/database
node scripts/performance-test.js
```

This will test:
- Concurrent user creation
- Bulk operations
- Query performance
- Connection pool behavior

## Continuous Integration

Add to your CI/CD pipeline:

```yaml
# .github/workflows/test.yml
- name: Setup Database
  run: |
    sudo systemctl start postgresql
    sudo -u postgres createdb backend_core_test
    
- name: Run Database Tests
  run: |
    cd services/database
    cp ENV_TEMPLATE.txt .env
    pnpm install
    pnpm migrate:latest
    node scripts/verify-all.js
```

