/**
 * Session Entity
 * Represents an active user session
 */
export interface Session {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    createdAt: Date;
    lastActivity: Date;
    ipAddress: string | null;
    userAgent: string | null;
    isActive: boolean;
}

/**
 * Session creation input
 * Fields required to create a new session
 */
export interface CreateSessionInput {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    ipAddress?: string;
    userAgent?: string;
    isActive?: boolean;
}

/**
 * Session update input
 * Fields that can be updated on an existing session
 */
export interface UpdateSessionInput {
    lastActivity?: Date;
    isActive?: boolean;
    expiresAt?: Date;
}

/**
 * Session with user information
 * Useful for authorization checks
 */
export interface SessionWithUser extends Session {
    user: {
        id: string;
        email: string;
        firstName: string | null;
        lastName: string | null;
        emailVerified: boolean;
        isActive: boolean;
    };
}

