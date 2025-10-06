import type { Knex } from 'knex';
import { getDb } from './connection.js';

/**
 * Transaction wrapper with automatic rollback on error
 * 
 * @example
 * ```typescript
 * const result = await withTransaction(async (trx) => {
 *   const user = await userRepo.create({ email: 'test@example.com' }, trx);
 *   const session = await sessionRepo.create({ userId: user.id }, trx);
 *   return { user, session };
 * });
 * ```
 */
export async function withTransaction<T>(
    callback: (trx: Knex.Transaction) => Promise<T>,
    existingTrx?: Knex.Transaction
): Promise<T> {
    // If transaction already exists, use it
    if (existingTrx) {
        return callback(existingTrx);
    }

    // Create new transaction
    const db = getDb();
    return db.transaction(callback);
}

/**
 * Execute multiple operations in a single transaction
 * Rolls back all operations if any fail
 */
export async function executeInTransaction<T>(
    operations: ((trx: Knex.Transaction) => Promise<T>)[],
    existingTrx?: Knex.Transaction
): Promise<T[]> {
    return withTransaction(async (trx) => {
        const results: T[] = [];
        for (const operation of operations) {
            const result = await operation(trx);
            results.push(result);
        }
        return results;
    }, existingTrx);
}

/**
 * Create a savepoint within an existing transaction
 * Useful for partial rollbacks
 */
export async function withSavepoint<T>(
    trx: Knex.Transaction,
    savepointName: string,
    callback: () => Promise<T>
): Promise<T> {
    await trx.raw(`SAVEPOINT ${savepointName}`);
    try {
        const result = await callback();
        await trx.raw(`RELEASE SAVEPOINT ${savepointName}`);
        return result;
    } catch (error) {
        await trx.raw(`ROLLBACK TO SAVEPOINT ${savepointName}`);
        throw error;
    }
}

