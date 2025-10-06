import type { Knex } from 'knex';
import { BaseRepository } from './base.repository.js';
import type { AuditLog, CreateAuditLogInput, AuditAction } from '../entities/audit-log.entity.js';
import type { PaginatedResult, PaginationParams } from '../utils/query-builder.js';

/**
 * Audit Logs Repository
 * Handles all database operations for audit logs
 */
export class AuditLogsRepository extends BaseRepository<AuditLog, CreateAuditLogInput, never> {
    constructor() {
        super('audit_logs');
    }

    /**
     * Find audit logs by user ID
     */
    async findByUserId(
        userId: string,
        pagination?: PaginationParams,
        trx?: Knex.Transaction
    ): Promise<PaginatedResult<AuditLog>> {
        return this.findPaginated(
            {
                filters: [{ field: 'user_id', operator: 'eq', value: userId }],
                sort: { field: 'created_at', order: 'desc' },
                pagination: pagination || { page: 1, limit: 50 },
            },
            trx
        );
    }

    /**
     * Find audit logs by action
     */
    async findByAction(
        action: string,
        pagination?: PaginationParams,
        trx?: Knex.Transaction
    ): Promise<PaginatedResult<AuditLog>> {
        return this.findPaginated(
            {
                filters: [{ field: 'action', operator: 'eq', value: action }],
                sort: { field: 'created_at', order: 'desc' },
                pagination: pagination || { page: 1, limit: 50 },
            },
            trx
        );
    }

    /**
     * Find audit logs by resource
     */
    async findByResource(
        resource: string,
        pagination?: PaginationParams,
        trx?: Knex.Transaction
    ): Promise<PaginatedResult<AuditLog>> {
        return this.findPaginated(
            {
                filters: [{ field: 'resource', operator: 'eq', value: resource }],
                sort: { field: 'created_at', order: 'desc' },
                pagination: pagination || { page: 1, limit: 50 },
            },
            trx
        );
    }

    /**
     * Find audit logs within date range
     */
    async findByDateRange(
        startDate: Date,
        endDate: Date,
        pagination?: PaginationParams,
        trx?: Knex.Transaction
    ): Promise<PaginatedResult<AuditLog>> {
        return this.findPaginated(
            {
                filters: [
                    { field: 'created_at', operator: 'gte', value: startDate },
                    { field: 'created_at', operator: 'lte', value: endDate },
                ],
                sort: { field: 'created_at', order: 'desc' },
                pagination: pagination || { page: 1, limit: 50 },
            },
            trx
        );
    }

    /**
     * Log an audit event
     */
    async log(
        action: AuditAction | string,
        options: {
            userId?: string;
            resource?: string;
            ipAddress?: string;
            userAgent?: string;
            metadata?: Record<string, any>;
        } = {},
        trx?: Knex.Transaction
    ): Promise<AuditLog> {
        return this.create(
            {
                action,
                userId: options.userId,
                resource: options.resource,
                ipAddress: options.ipAddress,
                userAgent: options.userAgent,
                metadata: options.metadata,
            },
            trx
        );
    }

    /**
     * Delete old audit logs (for maintenance)
     */
    async deleteOlderThan(days: number, trx?: Knex.Transaction): Promise<number> {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        return await this.query(trx)
            .where('created_at', '<', cutoffDate)
            .delete();
    }

    /**
     * Get audit log statistics for a user
     */
    async getUserStats(userId: string, trx?: Knex.Transaction): Promise<any> {
        const results = await this.query(trx)
            .where({ userId })
            .select('action')
            .count('* as count')
            .groupBy('action');

        return results.reduce((acc: any, row: any) => {
            acc[row.action] = Number(row.count);
            return acc;
        }, {});
    }

    /**
     * Get recent audit logs
     */
    async getRecent(limit = 100, trx?: Knex.Transaction): Promise<AuditLog[]> {
        const results = await this.query(trx)
            .orderBy('created_at', 'desc')
            .limit(limit);
        return results.map((r: any) => this.mapToEntity(r));
    }
}

// Export singleton instance
export const auditLogsRepository = new AuditLogsRepository();

