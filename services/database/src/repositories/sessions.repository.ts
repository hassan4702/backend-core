import type { Knex } from 'knex';
import { BaseRepository } from './base.repository.js';
import type { Session, CreateSessionInput, UpdateSessionInput, SessionWithUser } from '../entities/session.entity.js';

/**
 * Sessions Repository
 * Handles all database operations for user sessions
 */
export class SessionsRepository extends BaseRepository<Session, CreateSessionInput, UpdateSessionInput> {
    constructor() {
        super('sessions');
    }

    /**
     * Find a session by token hash
     */
    async findByTokenHash(tokenHash: string, trx?: Knex.Transaction): Promise<Session | null> {
        return this.findOne({ token_hash: tokenHash }, trx);
    }

    /**
     * Find a valid session by token hash (active and not expired)
     */
    async findValidSession(tokenHash: string, trx?: Knex.Transaction): Promise<Session | null> {
        const result = await this.query(trx)
            .where({ token_hash: tokenHash, is_active: true })
            .where('expires_at', '>', new Date())
            .first();
        return this.mapToEntity(result);
    }

    /**
     * Find a session with user information
     */
    async findWithUser(tokenHash: string, trx?: Knex.Transaction): Promise<SessionWithUser | null> {
        const result = await this.query(trx)
            .select(
                'sessions.*',
                'users.id as user_id',
                'users.email as user_email',
                'users.first_name as user_first_name',
                'users.last_name as user_last_name',
                'users.email_verified as user_email_verified',
                'users.is_active as user_is_active'
            )
            .innerJoin('users', 'sessions.user_id', 'users.id')
            .where('sessions.token_hash', tokenHash)
            .first();

        if (!result) return null;

        return this.mapToSessionWithUser(result);
    }

    /**
     * Find all active sessions for a user
     */
    async findActiveByUserId(userId: string, trx?: Knex.Transaction): Promise<Session[]> {
        const results = await this.query(trx)
            .where({ user_id: userId, is_active: true })
            .where('expires_at', '>', new Date());
        return results.map((r: any) => this.mapToEntity(r));
    }

    /**
     * Find all sessions for a user (active and inactive)
     */
    async findByUserId(userId: string, trx?: Knex.Transaction): Promise<Session[]> {
        return this.findAll({ user_id: userId }, trx);
    }

    /**
     * Update session's last activity timestamp
     */
    async updateLastActivity(sessionId: string, trx?: Knex.Transaction): Promise<Session | null> {
        return this.updateById(sessionId, { lastActivity: new Date() } as UpdateSessionInput, trx);
    }

    /**
     * Revoke a session (mark as inactive)
     */
    async revoke(sessionId: string, trx?: Knex.Transaction): Promise<Session | null> {
        return this.updateById(sessionId, { isActive: false } as UpdateSessionInput, trx);
    }

    /**
     * Revoke all sessions for a user
     */
    async revokeAllForUser(userId: string, trx?: Knex.Transaction): Promise<number> {
        const count = await this.query(trx)
            .where({ user_id: userId, is_active: true })
            .update({ is_active: false });
        return count;
    }

    /**
     * Revoke all sessions except the current one
     */
    async revokeAllExcept(userId: string, currentSessionId: string, trx?: Knex.Transaction): Promise<number> {
        const count = await this.query(trx)
            .where({ user_id: userId, is_active: true })
            .whereNot({ id: currentSessionId })
            .update({ is_active: false });
        return count;
    }

    /**
     * Delete expired sessions
     */
    async deleteExpired(trx?: Knex.Transaction): Promise<number> {
        return await this.query(trx)
            .where('expires_at', '<', new Date())
            .delete();
    }

    /**
     * Delete inactive sessions older than specified days
     */
    async deleteInactiveOlderThan(days: number, trx?: Knex.Transaction): Promise<number> {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        return await this.query(trx)
            .where({ is_active: false })
            .where('last_activity', '<', cutoffDate)
            .delete();
    }

    /**
     * Map database result to SessionWithUser
     */
    private mapToSessionWithUser(row: any): SessionWithUser {
        const session = this.mapToEntity(row) as Session;

        return {
            ...session,
            user: {
                id: row.user_id,
                email: row.user_email,
                firstName: row.user_first_name,
                lastName: row.user_last_name,
                emailVerified: row.user_email_verified,
                isActive: row.user_is_active,
            },
        };
    }
}

// Export singleton instance
export const sessionsRepository = new SessionsRepository();

