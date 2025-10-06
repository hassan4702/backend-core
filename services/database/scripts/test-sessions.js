import { usersRepository, sessionsRepository, destroyDb } from '../dist/index.js';

async function testSessions() {
    console.log(' Testing Sessions Repository...\n');

    let userId;

    try {
        // Setup: Create a user
        console.log(' Setup: Creating test user...');
        const user = await usersRepository.create({
            email: `session-test-${Date.now()}@example.com`,
            passwordHash: 'hashed_password',
        });
        userId = user.id;
        console.log(' Test user created\n');

        // Test 1: Create session
        console.log('1️⃣ Creating session...');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const session = await sessionsRepository.create({
            userId: user.id,
            tokenHash: `test_token_hash_${Date.now()}`,
            expiresAt,
            ipAddress: '127.0.0.1',
            userAgent: 'Test Agent',
        });
        console.log(' Session created:', session.id);

        // Test 2: Find valid session
        console.log('\n2️⃣ Finding valid session...');
        const validSession = await sessionsRepository.findValidSession(session.tokenHash);
        console.log(' Valid session found:', validSession !== null);

        // Test 3: Find sessions by user
        console.log('\n3️⃣ Finding sessions by user...');
        const userSessions = await sessionsRepository.findActiveByUserId(user.id);
        console.log(' Active sessions found:', userSessions.length);

        // Test 4: Update last activity
        console.log('\n4️⃣ Updating last activity...');
        await sessionsRepository.updateLastActivity(session.id);
        console.log(' Last activity updated');

        // Test 5: Revoke session
        console.log('\n5️⃣ Revoking session...');
        await sessionsRepository.revoke(session.id);
        const revokedSession = await sessionsRepository.findValidSession(session.tokenHash);
        console.log(' Session revoked:', revokedSession === null);

        // Test 6: Delete expired sessions
        console.log('\n6️⃣ Deleting expired sessions...');
        const deleted = await sessionsRepository.deleteExpired();
        console.log(' Expired sessions deleted:', deleted);

        console.log('\n All session tests passed!');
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

testSessions();

