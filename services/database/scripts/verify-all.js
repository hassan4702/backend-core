import { execSync } from 'child_process';

const tests = [
    { name: 'Health Check', script: 'node scripts/health-check.js' },
    { name: 'Users Repository', script: 'node scripts/test-users.js' },
    { name: 'Sessions Repository', script: 'node scripts/test-sessions.js' },
    { name: 'Email Tokens', script: 'node scripts/test-email-tokens.js' },
    { name: 'Transactions', script: 'node scripts/test-transactions.js' },
    { name: 'Pagination', script: 'node scripts/test-pagination.js' },
    { name: 'Complex Queries', script: 'node scripts/test-queries.js' },
];

console.log(' Running all verification tests...\n');

let passed = 0;
let failed = 0;

for (const test of tests) {
    try {
        console.log(`\n${'='.repeat(60)}`);
        console.log(`Running: ${test.name}`);
        console.log('='.repeat(60));
        execSync(test.script, { stdio: 'inherit', cwd: process.cwd() });
        passed++;
    } catch (error) {
        failed++;
        console.error(`\n ${test.name} failed`);
    }
}

console.log(`\n${'='.repeat(60)}`);
console.log(' Results:');
console.log(` Passed: ${passed}`);
console.log(` Failed: ${failed}`);
console.log('='.repeat(60));

process.exit(failed > 0 ? 1 : 0);

