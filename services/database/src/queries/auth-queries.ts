import type { Knex } from 'knex';
import { getDb } from '../utils/connection.js';

/**
 * Authentication related complex queries
 */
export class AuthQueries {
    private db: Knex;

    constructor() {
        this.db = getDb();
    }

    /**
     * Get user with active sessions count
     */
    async getUserWithSessionCount(userId: string): Promise<any> {
        const result = await this.db('users')
            .select(
                'users.*',
                this.db.raw('COUNT(sessions.id) as active_session_count')
            )
            .leftJoin('sessions', (join) => {
                join
                    .on('users.id', '=', 'sessions.user_id')
                    .andOn('sessions.is_active', '=', this.db.raw('true'))
                    .andOn('sessions.expires_at', '>', this.db.raw('CURRENT_TIMESTAMP'));
            })
            .where('users.id', userId)
            .groupBy('users.id')
            .first();

        return result;
    }

    /**
     * Get users who haven't verified email within timeframe
     */
    async getUnverifiedUsersOlderThan(days: number): Promise<any[]> {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        return await this.db('users')
            .select('*')
            .where('email_verified', false)
            .where('created_at', '<', cutoffDate);
    }

    /**
     * Get expired sessions that need cleanup
     */
    async getExpiredSessions(): Promise<any[]> {
        return await this.db('sessions')
            .select('*')
            .where('expires_at', '<', new Date())
            .orWhere((query) => {
                query
                    .where('is_active', false)
                    .where('last_activity', '<', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)); // 30 days
            });
    }

    /**
     * Get authentication statistics
     */
    async getAuthStats(): Promise<any> {
        const [totalUsers, activeUsers, verifiedUsers, activeSessions] = await Promise.all([
            this.db('users').count<{ count: string }>('* as count').first(),
            this.db('users').where('is_active', true).count<{ count: string }>('* as count').first(),
            this.db('users').where('email_verified', true).count<{ count: string }>('* as count').first(),
            this.db('sessions')
                .where('is_active', true)
                .where('expires_at', '>', new Date())
                .count<{ count: string }>('* as count')
                .first(),
        ]);

        return {
            totalUsers: Number(totalUsers?.count || 0),
            activeUsers: Number(activeUsers?.count || 0),
            verifiedUsers: Number(verifiedUsers?.count || 0),
            activeSessions: Number(activeSessions?.count || 0),
        };
    }

    /**
     * Get user login history from audit logs
     */
    async getUserLoginHistory(userId: string, limit = 10): Promise<any[]> {
        return await this.db('audit_logs')
            .select('*')
            .where('user_id', userId)
            .whereIn('action', ['USER_LOGIN', 'USER_LOGOUT', 'USER_LOGIN_FAILED'])
            .orderBy('created_at', 'desc')
            .limit(limit);
    }

    /**
     * Get failed login attempts for a user
     */
    async getFailedLoginAttempts(userId: string, minutes = 30): Promise<number> {
        const cutoffDate = new Date(Date.now() - minutes * 60 * 1000);

        const result = await this.db('audit_logs')
            .where('user_id', userId)
            .where('action', 'USER_LOGIN_FAILED')
            .where('created_at', '>', cutoffDate)
            .count('* as count')
            .first();

        return Number(result?.count || 0);
    }
}

// Export singleton instance
export const authQueries = new AuthQueries();

