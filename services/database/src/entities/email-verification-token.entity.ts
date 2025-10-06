/**
 * Email Verification Token Entity
 * Represents a token used for email verification
 */
export interface EmailVerificationToken {
    id: string;
    userId: string;
    token: string;
    expiresAt: Date;
    createdAt: Date;
    usedAt: Date | null;
}

/**
 * Email verification token creation input
 */
export interface CreateEmailVerificationTokenInput {
    userId: string;
    token: string;
    expiresAt: Date;
}

/**
 * Email verification token update input
 */
export interface UpdateEmailVerificationTokenInput {
    usedAt?: Date;
}

