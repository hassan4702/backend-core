import type { Knex } from 'knex';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment from process.cwd() first (host app), then fallback to package-local .env
dotenv.config();
try {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    dotenv.config({ path: path.resolve(__dirname, '../../.env') });
} catch { }

export interface DatabaseConfig {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    pool: {
        min: number;
        max: number;
    };
}

export const databaseConfig: DatabaseConfig = {
    host: process.env.DB_HOST as string,
    port: Number.parseInt(process.env.DB_PORT as string, 10),
    database: process.env.DB_NAME as string,
    user: process.env.DB_USER as string,
    password: process.env.DB_PASSWORD as string,
    pool: {
        min: Number.parseInt(process.env.DB_POOL_MIN as string, 10),
        max: Number.parseInt(process.env.DB_POOL_MAX as string, 10),
    },
};

// Note: paths are relative to this file at runtime (compiled to dist/config)
export const knexConfig: Knex.Config = {
    client: 'postgresql',
    connection: {
        host: databaseConfig.host,
        port: databaseConfig.port,
        database: databaseConfig.database,
        user: databaseConfig.user,
        password: databaseConfig.password,
    },
    pool: {
        min: databaseConfig.pool.min,
        max: databaseConfig.pool.max,
    },
    migrations: {
        // Keep JS migrations outside of TS root; runtime uses compiled JS
        directory: '../../src/schema_migrations',
        extension: 'js',
        tableName: 'knex_migrations',
    },
    seeds: {
        directory: '../../src/seeds',
        extension: 'js',
    },
};


