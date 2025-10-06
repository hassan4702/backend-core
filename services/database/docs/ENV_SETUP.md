# Environment Setup Guide

Complete guide for setting up and configuring the database service environment.

## Prerequisites

- **PostgreSQL 14+** installed and running
- **Node.js 18+** installed
- **pnpm** package manager installed

## Step 1: Create PostgreSQL Database

### On Windows:

```powershell
# Open PostgreSQL command line
psql -U postgres

# Create database
CREATE DATABASE backend_core_dev;

# Create a test database for testing
CREATE DATABASE backend_core_test;

# Verify databases created
\l

# Exit
\q
```

### On Linux/Mac:

```bash
# Open PostgreSQL command line
sudo -u postgres psql

# Create database
CREATE DATABASE backend_core_dev;

# Create a test database
CREATE DATABASE backend_core_test;

# Verify databases created
\l

# Exit
\q
```

## Step 2: Environment Variables

Create a `.env` file in `services/database/` directory:

```bash
cd services/database
cp ENV_TEMPLATE.txt .env
```

Edit `.env` with your specific values:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=backend_core_dev
DB_USER=postgres
DB_PASSWORD=your_postgres_password

# Connection Pool Settings
DB_POOL_MIN=2
DB_POOL_MAX=10

# Environment
NODE_ENV=development

# Optional: Test Database (for running tests)
TEST_DB_NAME=backend_core_test
```

### Environment Variable Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DB_HOST` | Yes | `localhost` | PostgreSQL host address |
| `DB_PORT` | Yes | `5432` | PostgreSQL port |
| `DB_NAME` | Yes | - | Database name |
| `DB_USER` | Yes | `postgres` | Database user |
| `DB_PASSWORD` | Yes | - | Database password |
| `DB_POOL_MIN` | No | `2` | Minimum connection pool size |
| `DB_POOL_MAX` | No | `10` | Maximum connection pool size |
| `NODE_ENV` | No | `development` | Environment (development/production) |
| `TEST_DB_NAME` | No | - | Test database name |

## Step 3: Install Dependencies

From the project root:

```bash
cd c:/Users/sa/backend-core
pnpm install
```

Or from the database service directory:

```bash
cd services/database
pnpm install
```

## Step 4: Verify Configuration

Check if the database connection works:

```bash
cd services/database
node scripts/health-check.js
```

Expected output:
```
 Checking database health...
 Database is healthy
```

If you see an error, check:
- PostgreSQL is running: `pg_isready -h localhost -p 5432`
- Database exists: `psql -U postgres -l`
- Credentials in `.env` are correct
- Firewall allows connections

## Step 5: Run Migrations

Create the database tables:

```bash
# From project root
pnpm db:migrate

# Or from database directory
cd services/database
pnpm migrate:latest
```

Expected output:
```
Using environment: development
Batch 1 run: 1 migrations
```

Verify tables were created:

```bash
psql -U postgres -d backend_core_dev -c "\dt"
```

You should see:
- users
- sessions
- email_verification_tokens
- password_reset_tokens
- audit_logs
- knex_migrations

## Step 6: (Optional) Seed Data

If you have seed files in `src/seeds/`:

```bash
pnpm db:seed
```

## Troubleshooting

### Connection Refused

```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solution:**
1. Check if PostgreSQL is running:
   ```bash
   # Windows
   Get-Service postgresql*
   
   # Linux/Mac
   sudo systemctl status postgresql
   ```

2. Start PostgreSQL if needed:
   ```bash
   # Windows
   Start-Service postgresql-x64-14
   
   # Linux/Mac
   sudo systemctl start postgresql
   ```

### Authentication Failed

```
Error: password authentication failed for user "postgres"
```

**Solution:**
1. Reset PostgreSQL password:
   ```bash
   # Windows (Run as Administrator)
   psql -U postgres
   ALTER USER postgres PASSWORD 'new_password';
   
   # Linux/Mac
   sudo -u postgres psql
   ALTER USER postgres PASSWORD 'new_password';
   ```

2. Update `.env` file with new password

### Database Does Not Exist

```
Error: database "backend_core_dev" does not exist
```

**Solution:**
```bash
psql -U postgres
CREATE DATABASE backend_core_dev;
\q
```

### Migration Errors

```
Error: migration failed
```

**Solution:**
1. Check migration status:
   ```bash
   cd services/database
   npx knex migrate:status --knexfile config/knexfile.js
   ```

2. Rollback and retry:
   ```bash
   pnpm migrate:rollback
   pnpm migrate:latest
   ```

3. If stuck, reset database (️ destroys data):
   ```bash
   psql -U postgres
   DROP DATABASE backend_core_dev;
   CREATE DATABASE backend_core_dev;
   \q
   pnpm migrate:latest
   ```

## Production Configuration

For production environments:

```env
# Production Database
DB_HOST=your-production-host.com
DB_PORT=5432
DB_NAME=backend_core_prod
DB_USER=prod_user
DB_PASSWORD=strong_production_password

# Larger pool for production
DB_POOL_MIN=5
DB_POOL_MAX=20

# Enable SSL
DB_SSL=true

# Environment
NODE_ENV=production
```

Update `config/knexfile.js` to enable SSL in production:

```javascript
production: {
  client: 'postgresql',
  connection: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: { rejectUnauthorized: false }, // Already configured
  },
  // ...
}
```

## Security Best Practices

1. **Never commit `.env` file** - It's in `.gitignore`
2. **Use strong passwords** in production
3. **Restrict database access** - Only allow specific IPs
4. **Use environment variables** for sensitive data
5. **Rotate credentials** regularly
6. **Enable SSL/TLS** in production
7. **Backup regularly** - See maintenance scripts

## Next Steps

After setup is complete:

1.  Run the verification tests (see `VERIFICATION.md`)
2.  Review the API documentation (see `README.md`)
3.  Check usage examples (see `USAGE.md`)
4.  Integrate with API service

## Quick Commands Reference

```bash
# Health check
node scripts/health-check.js

# Run migrations
pnpm db:migrate

# Rollback last migration
pnpm db:rollback

# Create new migration
pnpm migrate:make migration_name

# Run seeds
pnpm db:seed

# Build TypeScript
pnpm build

# Lint and format
pnpm check
```

