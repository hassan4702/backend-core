import {
    usersRepository,
    emailVerificationTokensRepository,
    destroyDb,
} from '../dist/index.js';

async function testEmailTokens() {
    console.log(' Testing Email Verification Tokens Repository...\n');

    let userId;

    try {
        // Setup
        console.log(' Setup: Creating test user...');
        const user = await usersRepository.create({
            email: 'email-test@example.com',
            passwordHash: 'hashed_password',
        });
        userId = user.id;
        console.log(' Test user created\n');

        // Test 1: Create token
        console.log('1️⃣ Creating verification token...');
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        const token = await emailVerificationTokensRepository.create({
            userId: user.id,
            token: 'verification_token_123',
            expiresAt,
        });
        console.log(' Token created:', token.id);

        // Test 2: Find valid token
        console.log('\n2️⃣ Finding valid token...');
        const validToken = await emailVerificationTokensRepository.findValidToken(
            'verification_token_123'
        );
        console.log(' Valid token found:', validToken !== null);

        // Test 3: Mark as used
        console.log('\n3️⃣ Marking token as used...');
        await emailVerificationTokensRepository.markAsUsed(token.id);
        const usedToken = await emailVerificationTokensRepository.findValidToken(
            'verification_token_123'
        );
        console.log(' Token marked as used:', usedToken === null);

        console.log('\n All email token tests passed!');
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

testEmailTokens();

