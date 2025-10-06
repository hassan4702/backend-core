/**
 * Database Health Check Script
 * Checks database connectivity and returns status
 */

import { checkDbHealth } from '../dist/utils/connection.js';

async function healthCheck() {
    console.log(' Checking database health...');

    try {
        const isHealthy = await checkDbHealth();

        if (isHealthy) {
            console.log(' Database is healthy');
            process.exit(0);
        } else {
            console.error(' Database health check failed');
            process.exit(1);
        }
    } catch (error) {
        console.error(' Database health check error:', error.message);
        process.exit(1);
    }
}

healthCheck();

