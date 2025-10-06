import { usersRepository, destroyDb } from '../dist/index.js';

async function testPagination() {
    console.log(' Testing Pagination...\n');

    const userIds = [];

    try {
        // Setup: Create 25 test users
        console.log(' Setup: Creating 25 test users...');
        for (let i = 1; i <= 25; i++) {
            const user = await usersRepository.create({
                email: `user${i}@example.com`,
                passwordHash: 'hashed_password',
                firstName: `User${i}`,
            });
            userIds.push(user.id);
        }
        console.log(' Test users created\n');

        // Test 1: First page
        console.log('1️⃣ Getting first page (limit: 10)...');
        const page1 = await usersRepository.findPaginated({
            sort: { field: 'email', order: 'asc' },
            pagination: { page: 1, limit: 10 },
        });
        console.log(' Page 1:', page1.data.length, 'users');
        console.log('   Total:', page1.pagination.total);
        console.log('   Total Pages:', page1.pagination.totalPages);
        console.log('   Has Next:', page1.pagination.hasNext);

        // Test 2: Second page
        console.log('\n2️⃣ Getting second page...');
        const page2 = await usersRepository.findPaginated({
            sort: { field: 'email', order: 'asc' },
            pagination: { page: 2, limit: 10 },
        });
        console.log(' Page 2:', page2.data.length, 'users');
        console.log('   Has Previous:', page2.pagination.hasPrevious);

        // Test 3: With filters
        console.log('\n3️⃣ Testing with filters...');
        const filtered = await usersRepository.findPaginated({
            filters: [
                { field: 'email', operator: 'like', value: '%user1%' }
            ],
            pagination: { page: 1, limit: 10 },
        });
        console.log(' Filtered results:', filtered.data.length, 'users');

        console.log('\n All pagination tests passed!');
    } catch (error) {
        console.error(' Test failed:', error.message);
        console.error(error.stack);
        process.exit(1);
    } finally {
        // Cleanup
        for (const id of userIds) {
            await usersRepository.deleteById(id);
        }
        await destroyDb();
    }
}

testPagination();

