# Getting Started with Database Service

Complete step-by-step guide to get the database service up and running.

##  Prerequisites

Before you begin, ensure you have:

-  **PostgreSQL 14+** installed and running
-  **Node.js 18+** installed
-  **pnpm** package manager installed
-  Basic knowledge of SQL and TypeScript

### Installing Prerequisites

**PostgreSQL:**
- Windows: Download from [postgresql.org](https://www.postgresql.org/download/windows/)
- Mac: `brew install postgresql@14`
- Linux: `sudo apt install postgresql-14`

**Node.js:**
- Download from [nodejs.org](https://nodejs.org/)
- Or use nvm: `nvm install 18`

**pnpm:**
```bash
npm install -g pnpm
```

##  Quick Start (5 minutes)

### 1. Navigate to Database Service

```bash
cd c:/Users/sa/backend-core/services/database
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Setup Environment

Copy the environment template:

```bash
# Windows PowerShell
Copy-Item ENV_TEMPLATE.txt .env

# Linux/Mac
cp ENV_TEMPLATE.txt .env
```

Edit `.env` and update with your PostgreSQL credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=backend_core_dev
DB_USER=postgres
DB_PASSWORD=your_password  # ← Change this!
```

### 4. Create Database

```bash
# Open PostgreSQL command line
psql -U postgres

# In psql:
CREATE DATABASE backend_core_dev;
\q
```

### 5. Run Migrations

```bash
pnpm migrate:latest
```

### 6. Verify Installation

```bash
node scripts/health-check.js
```

You should see:
```
 Checking database health...
 Database is healthy
```

##  You're Ready!

The database service is now set up and ready to use. 

##  Next Steps

Choose your path:

### For Developers Using the DAL

1. **Read the Quick Reference**
   ```bash
   cat QUICK_REFERENCE.md
   ```
   Learn common operations and patterns.

2. **Review Usage Examples**
   ```bash
   cat USAGE.md
   ```
   See detailed usage patterns.

3. **Try Example Code**
   ```bash
   cat examples/auth-workflow.example.ts
   ```
   Working code examples for authentication.

4. **Integrate with Your API**
   Add to your `services/api/package.json`:
   ```json
   {
     "dependencies": {
       "@backend-core/database": "workspace:*"
     }
   }
   ```

### For Database Administrators

1. **Understand the Schema**
   ```bash
   cat docs/auth-schema.md
   ```
   Complete database schema documentation.

2. **Learn Maintenance Tasks**
   Review the scripts in `scripts/` directory.

3. **Setup Backups**
   Configure regular database backups.

### For Testers

1. **Run All Verification Tests**
   ```bash
   node scripts/verify-all.js
   ```
   Comprehensive test suite.

2. **Read Verification Guide**
   ```bash
   cat VERIFICATION.md
   ```
   Step-by-step testing instructions.

##  Complete Documentation Index

| Document | Purpose | Audience |
|----------|---------|----------|
| **GETTING_STARTED.md** (this file) | Initial setup | Everyone |
| **ENV_SETUP.md** | Detailed environment configuration | Developers, DevOps |
| **VERIFICATION.md** | Testing all functionality | Developers, QA |
| **README.md** | Complete API documentation | Developers |
| **USAGE.md** | Detailed usage guide | Developers |
| **QUICK_REFERENCE.md** | Quick lookup guide | Developers |
| **docs/auth-schema.md** | Database schema details | DBAs, Developers |
| **examples/auth-workflow.example.ts** | Working code examples | Developers |

##  Common Tasks

### Check Database Status

```bash
node scripts/health-check.js
```

### View Tables

```bash
psql -U postgres -d backend_core_dev -c "\dt"
```

### View Current Migration Status

```bash
cd services/database
npx knex migrate:status --knexfile config/knexfile.js
```

### Create a New Migration

```bash
pnpm migrate:make create_new_table
```

### Rollback Last Migration

```bash
pnpm migrate:rollback
```

### Run All Tests

```bash
node scripts/verify-all.js
```

##  Troubleshooting

### Can't Connect to Database

**Error:** `Connection refused`

**Solution:**
```bash
# Check if PostgreSQL is running
pg_isready -h localhost -p 5432

# If not running, start it
# Windows:
Start-Service postgresql*

# Linux/Mac:
sudo systemctl start postgresql
```

### Authentication Failed

**Error:** `password authentication failed`

**Solution:**
1. Reset PostgreSQL password
2. Update `.env` file with correct password

See [ENV_SETUP.md](ENV_SETUP.md#troubleshooting) for detailed troubleshooting.

### Migration Failed

**Error:** `migration failed`

**Solution:**
```bash
# Check status
npx knex migrate:status --knexfile config/knexfile.js

# Rollback and retry
pnpm migrate:rollback
pnpm migrate:latest
```

##  Getting Help

1. **Check Documentation**
   - All guides are in the `services/database/` directory
   - Each guide has a troubleshooting section

2. **Review Examples**
   - Check `examples/` directory for working code
   - Review test scripts in `scripts/` directory

3. **Test Functionality**
   - Run verification scripts to identify issues
   - Check health-check script first

##  Security Checklist

Before deploying to production:

- [ ] Change default passwords
- [ ] Enable SSL/TLS for database connections
- [ ] Restrict database access to specific IPs
- [ ] Set up regular backups
- [ ] Enable audit logging
- [ ] Review and update `.env` file
- [ ] Never commit `.env` file to git
- [ ] Use environment variables in production
- [ ] Set up monitoring and alerts
- [ ] Document your production configuration

##  What You Get

With this database service, you have:

 **5 Authentication Tables**
- Users with email verification
- Session management
- Email verification tokens
- Password reset tokens
- Audit logs for compliance

 **Comprehensive DAL**
- Type-safe repositories
- Transaction support
- Pagination and filtering
- Complex queries
- Automatic cleanup utilities

 **Developer Experience**
- TypeScript support
- Clear error messages
- Extensive documentation
- Working examples
- Test scripts

 **Production Ready**
- Connection pooling
- Transaction management
- Error handling
- Security best practices
- Performance optimized

##  Success!

If you've completed all steps and the health check passes, you're ready to build amazing applications with a solid, type-safe database layer!

Need more details? Check the other documentation files or run the verification tests.

Happy coding! 

