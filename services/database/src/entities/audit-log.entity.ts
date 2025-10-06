/**
 * Audit Log Entity
 * Represents an audit trail entry for security and compliance
 */
export interface AuditLog {
    id: string;
    userId: string | null;
    action: string;
    resource: string | null;
    ipAddress: string | null;
    userAgent: string | null;
    metadata: Record<string, any> | null;
    createdAt: Date;
}

/**
 * Audit log creation input
 */
export interface CreateAuditLogInput {
    userId?: string;
    action: string;
    resource?: string;
    ipAddress?: string;
    userAgent?: string;
    metadata?: Record<string, any>;
}

/**
 * Common audit actions
 */
export enum AuditAction {
    // User actions
    USER_CREATED = 'USER_CREATED',
    USER_UPDATED = 'USER_UPDATED',
    USER_DELETED = 'USER_DELETED',
    USER_LOGIN = 'USER_LOGIN',
    USER_LOGOUT = 'USER_LOGOUT',
    USER_LOGIN_FAILED = 'USER_LOGIN_FAILED',

    // Email verification
    EMAIL_VERIFICATION_REQUESTED = 'EMAIL_VERIFICATION_REQUESTED',
    EMAIL_VERIFIED = 'EMAIL_VERIFIED',
    EMAIL_VERIFICATION_FAILED = 'EMAIL_VERIFICATION_FAILED',

    // Password actions
    PASSWORD_RESET_REQUESTED = 'PASSWORD_RESET_REQUESTED',
    PASSWORD_RESET = 'PASSWORD_RESET',
    PASSWORD_CHANGED = 'PASSWORD_CHANGED',
    PASSWORD_RESET_FAILED = 'PASSWORD_RESET_FAILED',

    // Session actions
    SESSION_CREATED = 'SESSION_CREATED',
    SESSION_EXPIRED = 'SESSION_EXPIRED',
    SESSION_REVOKED = 'SESSION_REVOKED',
}

