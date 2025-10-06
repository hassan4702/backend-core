/**
 * Migration: Create authentication tables
 * Creates Users, Sessions, EmailVerificationTokens, PasswordResetTokens, and AuditLogs tables
 */

export async function up(knex) {
    // Create Users table
    await knex.schema.createTable('users', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.string('email', 255).unique().notNullable();
        table.string('password_hash', 255).notNullable();
        table.string('first_name', 100);
        table.string('last_name', 100);
        table.boolean('email_verified').defaultTo(false);
        table.boolean('is_active').defaultTo(true);
        table.timestamp('created_at').defaultTo(knex.fn.now());
        table.timestamp('updated_at').defaultTo(knex.fn.now());
        table.timestamp('last_login_at');

        // Add email format constraint
        table.check(
            `email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$'`,
            [],
            'email_format'
        );
    });

    // Create indexes for Users table
    await knex.schema.raw('CREATE INDEX idx_users_email ON users(email)');
    await knex.schema.raw('CREATE INDEX idx_users_created_at ON users(created_at)');

    // Create Sessions table
    await knex.schema.createTable('sessions', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
        table.string('token_hash', 255).unique().notNullable();
        table.timestamp('expires_at').notNullable();
        table.timestamp('created_at').defaultTo(knex.fn.now());
        table.timestamp('last_activity').defaultTo(knex.fn.now());
        table.specificType('ip_address', 'INET');
        table.text('user_agent');
        table.boolean('is_active').defaultTo(true);

        // Add expiry constraint
        table.check('expires_at > created_at', [], 'valid_expiry');
    });

    // Create indexes for Sessions table
    await knex.schema.raw('CREATE INDEX idx_sessions_user_id ON sessions(user_id)');
    await knex.schema.raw('CREATE INDEX idx_sessions_token_hash ON sessions(token_hash)');
    await knex.schema.raw('CREATE INDEX idx_sessions_expires_at ON sessions(expires_at)');
    await knex.schema.raw('CREATE INDEX idx_sessions_is_active ON sessions(is_active)');
    await knex.schema.raw('CREATE INDEX idx_sessions_last_activity ON sessions(last_activity)');

    // Create EmailVerificationTokens table
    await knex.schema.createTable('email_verification_tokens', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
        table.string('token', 255).unique().notNullable();
        table.timestamp('expires_at').notNullable();
        table.timestamp('created_at').defaultTo(knex.fn.now());
        table.timestamp('used_at');

        // Add expiry constraint
        table.check('expires_at > created_at', [], 'valid_token_expiry');
    });

    // Create indexes for EmailVerificationTokens table
    await knex.schema.raw('CREATE INDEX idx_email_verification_user_id ON email_verification_tokens(user_id)');
    await knex.schema.raw('CREATE INDEX idx_email_verification_token ON email_verification_tokens(token)');

    // Create PasswordResetTokens table
    await knex.schema.createTable('password_reset_tokens', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
        table.string('token', 255).unique().notNullable();
        table.timestamp('expires_at').notNullable();
        table.timestamp('created_at').defaultTo(knex.fn.now());
        table.timestamp('used_at');

        // Add expiry constraint
        table.check('expires_at > created_at', [], 'valid_reset_expiry');
    });

    // Create indexes for PasswordResetTokens table
    await knex.schema.raw('CREATE INDEX idx_password_reset_user_id ON password_reset_tokens(user_id)');
    await knex.schema.raw('CREATE INDEX idx_password_reset_token ON password_reset_tokens(token)');

    // Create AuditLogs table
    await knex.schema.createTable('audit_logs', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.uuid('user_id').references('id').inTable('users').onDelete('SET NULL');
        table.string('action', 100).notNullable();
        table.string('resource', 100);
        table.specificType('ip_address', 'INET');
        table.text('user_agent');
        table.jsonb('metadata');
        table.timestamp('created_at').defaultTo(knex.fn.now());
    });

    // Create indexes for AuditLogs table
    await knex.schema.raw('CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id)');
    await knex.schema.raw('CREATE INDEX idx_audit_logs_action ON audit_logs(action)');
    await knex.schema.raw('CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at)');

    // Create trigger function for updating updated_at timestamp
    await knex.raw(`
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = CURRENT_TIMESTAMP;
      RETURN NEW;
    END;
    $$ language 'plpgsql';
  `);

    // Create trigger for Users table
    await knex.raw(`
    CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
  `);
}

export async function down(knex) {
    // Drop triggers first
    await knex.raw('DROP TRIGGER IF EXISTS update_users_updated_at ON users');
    await knex.raw('DROP FUNCTION IF EXISTS update_updated_at_column');

    // Drop tables in reverse order (respecting foreign keys)
    await knex.schema.dropTableIfExists('audit_logs');
    await knex.schema.dropTableIfExists('password_reset_tokens');
    await knex.schema.dropTableIfExists('email_verification_tokens');
    await knex.schema.dropTableIfExists('sessions');
    await knex.schema.dropTableIfExists('users');
}

