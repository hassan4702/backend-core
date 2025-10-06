import type { Knex } from 'knex';
import { BaseRepository } from './base.repository.js';
import type { User, CreateUserInput, UpdateUserInput, PublicUser } from '../entities/user.entity.js';

/**
 * Users Repository
 * Handles all database operations for users
 */
export class UsersRepository extends BaseRepository<User, CreateUserInput, UpdateUserInput> {
    constructor() {
        super('users');
    }

    /**
     * Find a user by email
     */
    async findByEmail(email: string, trx?: Knex.Transaction): Promise<User | null> {
        return this.findOne({ email }, trx);
    }

    /**
     * Find a user and return public data only (without password hash)
     */
    async findPublicById(id: string, trx?: Knex.Transaction): Promise<PublicUser | null> {
        const user = await this.findById(id, trx);
        if (!user) return null;
        return this.toPublicUser(user);
    }

    /**
     * Find a user by email and return public data only
     */
    async findPublicByEmail(email: string, trx?: Knex.Transaction): Promise<PublicUser | null> {
        const user = await this.findByEmail(email, trx);
        if (!user) return null;
        return this.toPublicUser(user);
    }

    /**
     * Update user's last login timestamp
     */
    async updateLastLogin(userId: string, trx?: Knex.Transaction): Promise<User | null> {
        return this.updateById(userId, { lastLoginAt: new Date() } as UpdateUserInput, trx);
    }

    /**
     * Check if email is already taken
     */
    async isEmailTaken(email: string, excludeUserId?: string, trx?: Knex.Transaction): Promise<boolean> {
        const query = this.query(trx).where({ email });
        if (excludeUserId) {
            query.whereNot({ id: excludeUserId });
        }
        const count = await query.count('* as count').first();
        return Number(count?.count) > 0;
    }

    /**
     * Find active users only
     */
    async findActiveUsers(trx?: Knex.Transaction): Promise<User[]> {
        return this.findAll({ isActive: true }, trx);
    }

    /**
     * Find users with unverified emails
     */
    async findUnverifiedUsers(trx?: Knex.Transaction): Promise<User[]> {
        return this.findAll({ emailVerified: false }, trx);
    }

    /**
     * Deactivate a user
     */
    async deactivate(userId: string, trx?: Knex.Transaction): Promise<User | null> {
        return this.updateById(userId, { isActive: false } as UpdateUserInput, trx);
    }

    /**
     * Activate a user
     */
    async activate(userId: string, trx?: Knex.Transaction): Promise<User | null> {
        return this.updateById(userId, { isActive: true } as UpdateUserInput, trx);
    }

    /**
     * Mark email as verified
     */
    async markEmailVerified(userId: string, trx?: Knex.Transaction): Promise<User | null> {
        return this.updateById(userId, { emailVerified: true } as UpdateUserInput, trx);
    }

    /**
     * Convert user to public user (without sensitive data)
     */
    private toPublicUser(user: User): PublicUser {
        const { passwordHash, ...publicUser } = user;
        return publicUser;
    }
}

// Export singleton instance
export const usersRepository = new UsersRepository();

