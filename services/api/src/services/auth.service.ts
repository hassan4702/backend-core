/**
 * Authentication Service
 * Demonstrates how to use the database service in your API
 */

import {
    usersRepository,
    sessionsRepository,
    emailVerificationTokensRepository,
    passwordResetTokensRepository,
    auditLogsRepository,
    withTransaction,
    AuditAction,
    type User,
    type PublicUser,
} from '@backend-core/database';

export class AuthService {
    /**
     * Register a new user
     */
    async register(
        email: string,
        passwordHash: string,
        firstName?: string,
        lastName?: string,
        ipAddress?: string,
        userAgent?: string
    ): Promise<{ user: PublicUser; verificationToken: string }> {
        return withTransaction(async (trx) => {
            // Create user
            const user = await usersRepository.create(
                {
                    email,
                    passwordHash,
                    firstName,
                    lastName,
                    emailVerified: false,
                    isActive: true,
                },
                trx
            );

            // Create email verification token
            const token = this.generateSecureToken();
            const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

            await emailVerificationTokensRepository.create(
                {
                    userId: user.id,
                    token,
                    expiresAt,
                },
                trx
            );

            // Log the registration
            await auditLogsRepository.log(
                AuditAction.USER_CREATED,
                {
                    userId: user.id,
                    ipAddress,
                    userAgent,
                    metadata: { email },
                },
                trx
            );

            return {
                user: this.toPublicUser(user),
                verificationToken: token,
            };
        });
    }

    /**
     * Login user
     */
    async login(
        email: string,
        passwordHash: string,
        ipAddress?: string,
        userAgent?: string
    ): Promise<{ user: PublicUser; session: any; token: string }> {
        return withTransaction(async (trx) => {
            // Find user by email
            const user = await usersRepository.findByEmail(email, trx);

            if (!user) {
                await auditLogsRepository.log(
                    AuditAction.USER_LOGIN_FAILED,
                    {
                        ipAddress,
                        userAgent,
                        metadata: { email, reason: 'user_not_found' },
                    },
                    trx
                );
                throw new Error('Invalid credentials');
            }

            // Verify password (implement your password verification logic)
            const isPasswordValid = await this.verifyPassword(passwordHash, user.passwordHash);

            if (!isPasswordValid) {
                await auditLogsRepository.log(
                    AuditAction.USER_LOGIN_FAILED,
                    {
                        userId: user.id,
                        ipAddress,
                        userAgent,
                        metadata: { reason: 'invalid_password' },
                    },
                    trx
                );
                throw new Error('Invalid credentials');
            }

            // Check if user is active
            if (!user.isActive) {
                throw new Error('Account is inactive');
            }

            // Create session
            const tokenHash = this.generateSecureToken();
            const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

            const session = await sessionsRepository.create(
                {
                    userId: user.id,
                    tokenHash,
                    expiresAt,
                    ipAddress,
                    userAgent,
                },
                trx
            );

            // Update last login
            await usersRepository.updateLastLogin(user.id, trx);

            // Log successful login
            await auditLogsRepository.log(
                AuditAction.USER_LOGIN,
                {
                    userId: user.id,
                    ipAddress,
                    userAgent,
                },
                trx
            );

            return {
                user: this.toPublicUser(user),
                session,
                token: tokenHash,
            };
        });
    }

    /**
     * Verify email with token
     */
    async verifyEmail(token: string): Promise<{ success: boolean }> {
        return withTransaction(async (trx) => {
            // Find valid token
            const verificationToken = await emailVerificationTokensRepository.findValidToken(token, trx);

            if (!verificationToken) {
                throw new Error('Invalid or expired token');
            }

            // Mark user's email as verified
            await usersRepository.markEmailVerified(verificationToken.userId, trx);

            // Mark token as used
            await emailVerificationTokensRepository.markAsUsed(verificationToken.id, trx);

            // Log the verification
            await auditLogsRepository.log(
                AuditAction.EMAIL_VERIFIED,
                {
                    userId: verificationToken.userId,
                },
                trx
            );

            return { success: true };
        });
    }

    /**
     * Logout user
     */
    async logout(sessionId: string, userId: string): Promise<{ success: boolean }> {
        return withTransaction(async (trx) => {
            // Revoke session
            await sessionsRepository.revoke(sessionId, trx);

            // Log logout
            await auditLogsRepository.log(
                AuditAction.USER_LOGOUT,
                {
                    userId,
                },
                trx
            );

            return { success: true };
        });
    }

    /**
     * Get user sessions
     */
    async getUserSessions(userId: string): Promise<any[]> {
        const sessions = await sessionsRepository.findActiveByUserId(userId);
        return sessions.map((session) => ({
            id: session.id,
            createdAt: session.createdAt,
            lastActivity: session.lastActivity,
            ipAddress: session.ipAddress,
            userAgent: session.userAgent,
        }));
    }

    /**
     * Validate session token
     */
    async validateSession(tokenHash: string): Promise<{ user: PublicUser; session: any } | null> {
        const session = await sessionsRepository.findValidSession(tokenHash);
        if (!session) {
            return null;
        }

        const user = await usersRepository.findPublicById(session.userId);
        if (!user) {
            return null;
        }

        return { user, session };
    }

    /**
     * Convert user to public user (without sensitive data)
     */
    private toPublicUser(user: User): PublicUser {
        const { passwordHash, ...publicUser } = user;
        return publicUser;
    }

    /**
     * Generate secure random token
     */
    private generateSecureToken(): string {
        // In production, use crypto.randomBytes or similar
        return Math.random().toString(36).substring(2) + Date.now().toString(36);
    }

    /**
     * Verify password (implement with bcrypt/argon2)
     */
    private async verifyPassword(provided: string, stored: string): Promise<boolean> {
        // Implement with bcrypt.compare or argon2.verify
        // For demo purposes only:
        return provided === stored;
    }
}

// Export singleton instance
export const authService = new AuthService();
