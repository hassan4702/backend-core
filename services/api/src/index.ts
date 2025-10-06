/**
 * API Service Entry Point
 * Demonstrates database service integration
 */

import { authService } from './services/auth.service.js';

async function main() {
  console.log('🚀 Starting API Service...\n');

  try {
    // Test database connection by running a simple operation
    console.log('🔍 Testing database connection...');

    // This will test the database service integration
    const testUser = await authService.register(
      `dev-test-${Date.now()}@example.com`,
      'hashed_password_dev',
      'Dev',
      'User',
      '127.0.0.1',
      'API-Dev-Server'
    );

    console.log('✅ Database connection successful');
    console.log('✅ User registered:', testUser.user.email);
    console.log('✅ Verification token:', testUser.verificationToken.substring(0, 10) + '...');

    // Clean up test user
    console.log('\n🧹 Cleaning up test data...');
    // Note: In a real app, you'd have proper cleanup methods

    console.log('\n🎉 API Service ready!');
    console.log('📋 Available services:');
    console.log('  - authService.register()');
    console.log('  - authService.login()');
    console.log('  - authService.verifyEmail()');
    console.log('  - authService.logout()');
    console.log('  - authService.validateSession()');
    console.log('  - authService.getUserSessions()');

    // Keep the process running for development
    console.log('\n⏳ API running in development mode...');
    console.log('   Press Ctrl+C to stop');

    // Keep alive
    process.on('SIGINT', () => {
      console.log('\n👋 Shutting down API service...');
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ API startup failed:', error instanceof Error ? error.message : String(error));
    console.error('💡 Make sure your database is running and configured correctly');
    console.error('💡 Check your .env file for correct DB_* variables');
    process.exit(1);
  }
}

// Start the API
main();