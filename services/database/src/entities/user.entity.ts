/**
 * User Entity
 * Represents a user in the system
 */
export interface User {
    id: string;
    email: string;
    passwordHash: string;
    firstName: string | null;
    lastName: string | null;
    emailVerified: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    lastLoginAt: Date | null;
}

/**
 * User creation input
 * Fields required to create a new user
 */
export interface CreateUserInput {
    email: string;
    passwordHash: string;
    firstName?: string;
    lastName?: string;
    emailVerified?: boolean;
    isActive?: boolean;
}

/**
 * User update input
 * Fields that can be updated on an existing user
 */
export interface UpdateUserInput {
    email?: string;
    passwordHash?: string;
    firstName?: string;
    lastName?: string;
    emailVerified?: boolean;
    isActive?: boolean;
    lastLoginAt?: Date;
}

/**
 * User without sensitive data
 * Safe to return in API responses
 */
export type PublicUser = Omit<User, 'passwordHash'>;

