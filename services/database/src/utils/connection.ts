import knex, { type Knex } from 'knex';
import { knexConfig } from '../config/database.config.js';

/**
 * Database connection singleton
 * Manages a single Knex instance throughout the application lifecycle
 */
class DatabaseConnection {
    private static instance: Knex | null = null;

    /**
     * Get the database connection instance
     * Creates a new connection if one doesn't exist
     */
    static getInstance(): Knex {
        if (!DatabaseConnection.instance) {
            DatabaseConnection.instance = knex(knexConfig);
        }
        return DatabaseConnection.instance;
    }

    /**
     * Destroy the database connection
     * Useful for cleanup in tests or graceful shutdowns
     */
    static async destroy(): Promise<void> {
        if (DatabaseConnection.instance) {
            await DatabaseConnection.instance.destroy();
            DatabaseConnection.instance = null;
        }
    }

    /**
     * Check if the database connection is healthy
     */
    static async healthCheck(): Promise<boolean> {
        try {
            const db = DatabaseConnection.getInstance();
            await db.raw('SELECT 1');
            return true;
        } catch (error) {
            console.error('Database health check failed:', error);
            return false;
        }
    }
}

/**
 * Get the database connection instance
 */
export const getDb = (): Knex => DatabaseConnection.getInstance();

/**
 * Destroy the database connection
 */
export const destroyDb = async (): Promise<void> => {
    await DatabaseConnection.destroy();
};

/**
 * Check database health
 */
export const checkDbHealth = async (): Promise<boolean> => {
    return DatabaseConnection.healthCheck();
};

export default DatabaseConnection;

