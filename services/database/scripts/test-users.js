import { usersRepository, destroyDb } from '../dist/index.js';

async function testUsers() {
    console.log(' Testing Users Repository...\n');

    try {
        // Test 1: Create user
        console.log('1️⃣ Creating user...');
        const user = await usersRepository.create({
            email: 'test@example.com',
            passwordHash: 'hashed_password',
            firstName: 'John',
            lastName: 'Doe',
        });
        console.log(' User created:', user.id);

        // Test 2: Find by email
        console.log('\n2️⃣ Finding user by email...');
        const foundUser = await usersRepository.findByEmail('test@example.com');
        console.log(' User found:', foundUser.email);

        // Test 3: Find by ID
        console.log('\n3️⃣ Finding user by ID...');
        const userById = await usersRepository.findById(user.id);
        console.log(' User found:', userById.id);

        // Test 4: Update user
        console.log('\n4️⃣ Updating user...');
        const updated = await usersRepository.updateById(user.id, {
            firstName: 'Jane',
        });
        console.log(' User updated:', updated.firstName);

        // Test 5: Mark email verified
        console.log('\n5️⃣ Marking email as verified...');
        await usersRepository.markEmailVerified(user.id);
        const verified = await usersRepository.findById(user.id);
        console.log(' Email verified:', verified.emailVerified);

        // Test 6: Check email taken
        console.log('\n6️⃣ Checking if email is taken...');
        const isTaken = await usersRepository.isEmailTaken('test@example.com');
        console.log(' Email is taken:', isTaken);

        // Test 7: Delete user
        console.log('\n7️⃣ Deleting user...');
        await usersRepository.deleteById(user.id);
        const deleted = await usersRepository.findById(user.id);
        console.log(' User deleted:', deleted === null);

        console.log('\n All user tests passed!');
    } catch (error) {
        console.error(' Test failed:', error.message);
        console.error(error.stack);
        process.exit(1);
    } finally {
        await destroyDb();
    }
}

testUsers();

