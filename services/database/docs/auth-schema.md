# Authentication Schema Documentation

Complete documentation for the authentication database schema.

## Overview

The authentication system consists of five main tables:

1. **Users** - Core user accounts
2. **Sessions** - Active user sessions
3. **EmailVerificationTokens** - Email verification tokens
4. **PasswordResetTokens** - Password reset tokens
5. **AuditLogs** - Security audit trail

## Tables

### Users

Stores user account information.

**Columns:**

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique user identifier |
| email | VARCHAR(255) | UNIQUE, NOT NULL | User's email address |
| password_hash | VARCHAR(255) | NOT NULL | Hashed password |
| first_name | VARCHAR(100) | - | User's first name |
| last_name | VARCHAR(100) | - | User's last name |
| email_verified | BOOLEAN | DEFAULT FALSE | Email verification status |
| is_active | BOOLEAN | DEFAULT TRUE | Account active status |
| created_at | TIMESTAMP | DEFAULT NOW() | Account creation timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |
| last_login_at | TIMESTAMP | - | Last login timestamp |

**Indexes:**
- `idx_users_email` on `email`
- `idx_users_created_at` on `created_at`

**Constraints:**
- Email must match regex: `^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$`

**Triggers:**
- Auto-updates `updated_at` on record modification

---

### Sessions

Stores active user sessions and session history.

**Columns:**

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique session identifier |
| user_id | UUID | FK → users.id, NOT NULL | Associated user |
| token_hash | VARCHAR(255) | UNIQUE, NOT NULL | Hashed session token |
| expires_at | TIMESTAMP | NOT NULL | Session expiration time |
| created_at | TIMESTAMP | DEFAULT NOW() | Session creation time |
| last_activity | TIMESTAMP | DEFAULT NOW() | Last activity timestamp |
| ip_address | INET | - | Client IP address |
| user_agent | TEXT | - | Client user agent |
| is_active | BOOLEAN | DEFAULT TRUE | Session active status |

**Indexes:**
- `idx_sessions_user_id` on `user_id`
- `idx_sessions_token_hash` on `token_hash`
- `idx_sessions_expires_at` on `expires_at`
- `idx_sessions_is_active` on `is_active`
- `idx_sessions_last_activity` on `last_activity`

**Constraints:**
- `expires_at` must be greater than `created_at`
- ON DELETE CASCADE from users

---

### EmailVerificationTokens

Stores tokens for email verification.

**Columns:**

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique token identifier |
| user_id | UUID | FK → users.id, NOT NULL | Associated user |
| token | VARCHAR(255) | UNIQUE, NOT NULL | Verification token |
| expires_at | TIMESTAMP | NOT NULL | Token expiration time |
| created_at | TIMESTAMP | DEFAULT NOW() | Token creation time |
| used_at | TIMESTAMP | - | Token usage timestamp |

**Indexes:**
- `idx_email_verification_user_id` on `user_id`
- `idx_email_verification_token` on `token`

**Constraints:**
- `expires_at` must be greater than `created_at`
- ON DELETE CASCADE from users

---

### PasswordResetTokens

Stores tokens for password reset.

**Columns:**

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique token identifier |
| user_id | UUID | FK → users.id, NOT NULL | Associated user |
| token | VARCHAR(255) | UNIQUE, NOT NULL | Reset token |
| expires_at | TIMESTAMP | NOT NULL | Token expiration time |
| created_at | TIMESTAMP | DEFAULT NOW() | Token creation time |
| used_at | TIMESTAMP | - | Token usage timestamp |

**Indexes:**
- `idx_password_reset_user_id` on `user_id`
- `idx_password_reset_token` on `token`

**Constraints:**
- `expires_at` must be greater than `created_at`
- ON DELETE CASCADE from users

---

### AuditLogs

Stores audit trail for security and compliance.

**Columns:**

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique log identifier |
| user_id | UUID | FK → users.id | Associated user (nullable) |
| action | VARCHAR(100) | NOT NULL | Action performed |
| resource | VARCHAR(100) | - | Resource affected |
| ip_address | INET | - | Client IP address |
| user_agent | TEXT | - | Client user agent |
| metadata | JSONB | - | Additional metadata |
| created_at | TIMESTAMP | DEFAULT NOW() | Log creation time |

**Indexes:**
- `idx_audit_logs_user_id` on `user_id`
- `idx_audit_logs_action` on `action`
- `idx_audit_logs_created_at` on `created_at`

**Constraints:**
- ON DELETE SET NULL from users (preserve logs)

---

## Common Audit Actions

```typescript
enum AuditAction {
  // User actions
  USER_CREATED = 'USER_CREATED',
  USER_UPDATED = 'USER_UPDATED',
  USER_DELETED = 'USER_DELETED',
  USER_LOGIN = 'USER_LOGIN',
  USER_LOGOUT = 'USER_LOGOUT',
  USER_LOGIN_FAILED = 'USER_LOGIN_FAILED',
  
  // Email verification
  EMAIL_VERIFICATION_REQUESTED = 'EMAIL_VERIFICATION_REQUESTED',
  EMAIL_VERIFIED = 'EMAIL_VERIFIED',
  EMAIL_VERIFICATION_FAILED = 'EMAIL_VERIFICATION_FAILED',
  
  // Password actions
  PASSWORD_RESET_REQUESTED = 'PASSWORD_RESET_REQUESTED',
  PASSWORD_RESET = 'PASSWORD_RESET',
  PASSWORD_CHANGED = 'PASSWORD_CHANGED',
  PASSWORD_RESET_FAILED = 'PASSWORD_RESET_FAILED',
  
  // Session actions
  SESSION_CREATED = 'SESSION_CREATED',
  SESSION_EXPIRED = 'SESSION_EXPIRED',
  SESSION_REVOKED = 'SESSION_REVOKED',
}
```

## Relationships

```
Users (1) ──< (N) Sessions
Users (1) ──< (N) EmailVerificationTokens
Users (1) ──< (N) PasswordResetTokens
Users (1) ──< (N) AuditLogs [nullable]
```

## Maintenance Tasks

### Regular Cleanup

1. **Expired Sessions** - Delete sessions where `expires_at < NOW()`
2. **Old Inactive Sessions** - Delete inactive sessions older than 30 days
3. **Used Tokens** - Delete used email/password tokens older than 90 days
4. **Old Audit Logs** - Archive or delete audit logs older than 1 year

### Example Cleanup Query

```sql
-- Clean up expired sessions
DELETE FROM sessions WHERE expires_at < NOW();

-- Clean up old inactive sessions
DELETE FROM sessions 
WHERE is_active = false 
  AND last_activity < NOW() - INTERVAL '30 days';

-- Clean up used verification tokens
DELETE FROM email_verification_tokens 
WHERE used_at IS NOT NULL 
  AND used_at < NOW() - INTERVAL '90 days';
```

## Security Considerations

1. **Password Hashing**: Always store hashed passwords using bcrypt/argon2
2. **Token Security**: Use cryptographically secure random tokens
3. **Session Management**: Implement session rotation and timeout
4. **Audit Logging**: Log all security-sensitive operations
5. **Data Retention**: Implement appropriate retention policies
6. **Rate Limiting**: Track failed login attempts for brute force protection

