import type { Knex } from 'knex';
import { BaseRepository } from './base.repository.js';
import type {
    EmailVerificationToken,
    CreateEmailVerificationTokenInput,
    UpdateEmailVerificationTokenInput,
} from '../entities/email-verification-token.entity.js';

/**
 * Email Verification Tokens Repository
 * Handles all database operations for email verification tokens
 */
export class EmailVerificationTokensRepository extends BaseRepository<
    EmailVerificationToken,
    CreateEmailVerificationTokenInput,
    UpdateEmailVerificationTokenInput
> {
    constructor() {
        super('email_verification_tokens');
    }

    /**
     * Find a token by token string
     */
    async findByToken(token: string, trx?: Knex.Transaction): Promise<EmailVerificationToken | null> {
        return this.findOne({ token }, trx);
    }

    /**
     * Find a valid token (not expired and not used)
     */
    async findValidToken(token: string, trx?: Knex.Transaction): Promise<EmailVerificationToken | null> {
        const result = await this.query(trx)
            .where({ token })
            .whereNull('used_at')
            .where('expires_at', '>', new Date())
            .first();
        return this.mapToEntity(result);
    }

    /**
     * Find all tokens for a user
     */
    async findByUserId(userId: string, trx?: Knex.Transaction): Promise<EmailVerificationToken[]> {
        return this.findAll({ userId }, trx);
    }

    /**
     * Find unused tokens for a user
     */
    async findUnusedByUserId(userId: string, trx?: Knex.Transaction): Promise<EmailVerificationToken[]> {
        const results = await this.query(trx)
            .where({ userId })
            .whereNull('used_at');
        return results.map((r: any) => this.mapToEntity(r));
    }

    /**
     * Mark a token as used
     */
    async markAsUsed(tokenId: string, trx?: Knex.Transaction): Promise<EmailVerificationToken | null> {
        return this.updateById(tokenId, { usedAt: new Date() } as UpdateEmailVerificationTokenInput, trx);
    }

    /**
     * Mark a token as used by token string
     */
    async markAsUsedByToken(token: string, trx?: Knex.Transaction): Promise<EmailVerificationToken | null> {
        const dbData = this.mapToDb({ usedAt: new Date() });
        const [result] = await this.query(trx)
            .where({ token })
            .update(dbData)
            .returning('*');
        return result ? this.mapToEntity(result) : null;
    }

    /**
     * Delete expired tokens
     */
    async deleteExpired(trx?: Knex.Transaction): Promise<number> {
        return await this.query(trx)
            .where('expires_at', '<', new Date())
            .delete();
    }

    /**
     * Delete all unused tokens for a user
     */
    async deleteUnusedForUser(userId: string, trx?: Knex.Transaction): Promise<number> {
        return await this.query(trx)
            .where({ userId })
            .whereNull('used_at')
            .delete();
    }

    /**
     * Delete used tokens older than specified days
     */
    async deleteUsedOlderThan(days: number, trx?: Knex.Transaction): Promise<number> {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        return await this.query(trx)
            .whereNotNull('used_at')
            .where('used_at', '<', cutoffDate)
            .delete();
    }
}

// Export singleton instance
export const emailVerificationTokensRepository = new EmailVerificationTokensRepository();

