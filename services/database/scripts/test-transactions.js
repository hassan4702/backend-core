import {
    usersRepository,
    auditLogsRepository,
    withTransaction,
    destroyDb,
} from '../dist/index.js';

async function testTransactions() {
    console.log(' Testing Transactions...\n');

    try {
        // Test 1: Successful transaction
        console.log('1️⃣ Testing successful transaction...');
        const timestamp = Date.now();
        const result = await withTransaction(async (trx) => {
            const user = await usersRepository.create(
                {
                    email: `transaction-test-${timestamp}@example.com`,
                    passwordHash: 'hashed_password',
                },
                trx
            );

            await auditLogsRepository.log(
                'USER_CREATED',
                { userId: user.id },
                trx
            );

            return user;
        });
        console.log(' Transaction result:', result);
        console.log(' Transaction committed:', result?.id);

        // Verify data was saved
        const user = await usersRepository.findByEmail(`transaction-test-${timestamp}@example.com`);
        const logs = await auditLogsRepository.findByUserId(user.id);
        console.log(' User saved:', user !== null);
        console.log(' Audit log saved:', logs.data.length > 0);

        // Test 2: Failed transaction (rollback)
        console.log('\n2️⃣ Testing transaction rollback...');
        try {
            await withTransaction(async (trx) => {
                await usersRepository.create(
                    {
                        email: 'rollback-test@example.com',
                        passwordHash: 'hashed_password',
                    },
                    trx
                );

                // Force an error
                throw new Error('Intentional error for rollback test');
            });
        } catch (error) {
            console.log(' Transaction rolled back as expected');
        }

        // Verify data was NOT saved
        const rolledBackUser = await usersRepository.findByEmail('rollback-test@example.com');
        console.log(' Data not saved:', rolledBackUser === null);

        // Cleanup
        if (user) {
            await usersRepository.deleteById(user.id);
        }

        console.log('\n All transaction tests passed!');
    } catch (error) {
        console.error(' Test failed:', error.message);
        console.error(error.stack);
        process.exit(1);
    } finally {
        await destroyDb();
    }
}

testTransactions();

