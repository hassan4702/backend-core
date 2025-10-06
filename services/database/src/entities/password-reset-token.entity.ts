/**
 * Password Reset Token Entity
 * Represents a token used for password reset
 */
export interface PasswordResetToken {
    id: string;
    userId: string;
    token: string;
    expiresAt: Date;
    createdAt: Date;
    usedAt: Date | null;
}

/**
 * Password reset token creation input
 */
export interface CreatePasswordResetTokenInput {
    userId: string;
    token: string;
    expiresAt: Date;
}

/**
 * Password reset token update input
 */
export interface UpdatePasswordResetTokenInput {
    usedAt?: Date;
}

