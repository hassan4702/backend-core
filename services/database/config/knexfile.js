import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the project root (services/database/)
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const config = {
    development: {
        client: 'postgresql',
        connection: {
            host: process.env.DB_HOST,
            port: parseInt(process.env.DB_PORT, 10),
            database: process.env.DB_NAME,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
        },
        pool: {
            min: parseInt(process.env.DB_POOL_MIN || '2', 10),
            max: parseInt(process.env.DB_POOL_MAX || '10', 10),
        },
        migrations: {
            directory: '../src/schema_migrations',
            extension: 'js',
            tableName: 'knex_migrations',
        },
        seeds: {
            directory: '../src/seeds',
            extension: 'js',
        },
    },

    production: {
        client: 'postgresql',
        connection: {
            host: process.env.DB_HOST,
            port: parseInt(process.env.DB_PORT, 10),
            database: process.env.DB_NAME,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            ssl: { rejectUnauthorized: false },
        },
        pool: {
            min: parseInt(process.env.DB_POOL_MIN || '2', 10),
            max: parseInt(process.env.DB_POOL_MAX || '20', 10),
        },
        migrations: {
            directory: '../src/schema_migrations',
            extension: 'js',
            tableName: 'knex_migrations',
        },
    },
};

export default config;

