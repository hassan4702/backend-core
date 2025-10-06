import {
    usersRepository,
    sessionsRepository,
    authQueries,
    destroyDb,
} from '../dist/index.js';

async function testQueries() {
    console.log(' Testing Complex Queries...\n');

    let userId;

    try {
        // Setup
        console.log(' Setup: Creating test data...');
        const user = await usersRepository.create({
            email: 'query-test@example.com',
            passwordHash: 'hashed_password',
            emailVerified: true,
            isActive: true,
        });
        userId = user.id;

        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await sessionsRepository.create({
            userId: user.id,
            tokenHash: 'test_token',
            expiresAt,
        });
        console.log(' Test data created\n');

        // Test 1: Get auth stats
        console.log('1️⃣ Getting authentication statistics...');
        const stats = await authQueries.getAuthStats();
        console.log(' Stats retrieved:');
        console.log('   Total Users:', stats.totalUsers);
        console.log('   Active Users:', stats.activeUsers);
        console.log('   Verified Users:', stats.verifiedUsers);
        console.log('   Active Sessions:', stats.activeSessions);

        // Test 2: Get user with session count
        console.log('\n2️⃣ Getting user with session count...');
        const userWithSessions = await authQueries.getUserWithSessionCount(user.id);
        console.log(' User with sessions:', userWithSessions.active_session_count);

        console.log('\n All query tests passed!');
    } catch (error) {
        console.error(' Test failed:', error.message);
        console.error(error.stack);
        process.exit(1);
    } finally {
        // Cleanup
        if (userId) {
            await usersRepository.deleteById(userId);
        }
        await destroyDb();
    }
}

testQueries();

