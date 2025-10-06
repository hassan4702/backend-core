import type { Knex } from 'knex';
import { getDb } from '../utils/connection.js';
import type { PaginationParams, PaginatedResult, SortParams, FilterCondition } from '../utils/query-builder.js';
import { applyPagination, applySort, applyFilters, getPaginatedResults } from '../utils/query-builder.js';

/**
 * Base Repository
 * Provides common CRUD operations for all repositories
 * 
 * @template T - The entity type
 * @template TCreate - The creation input type
 * @template TUpdate - The update input type
 */
export abstract class BaseRepository<T, TCreate extends Record<string, any>, TUpdate extends Record<string, any>> {
    protected tableName: string;
    protected db: Knex;

    constructor(tableName: string) {
        this.tableName = tableName;
        this.db = getDb();
    }

    /**
     * Get a query builder for the table
     */
    protected query(trx?: Knex.Transaction): Knex.QueryBuilder {
        return trx ? trx(this.tableName) : this.db(this.tableName);
    }

    /**
     * Find a record by ID
     */
    async findById(id: string, trx?: Knex.Transaction): Promise<T | null> {
        const result = await this.query(trx).where({ id }).first();
        return this.mapToEntity(result);
    }

    /**
     * Find multiple records by IDs
     */
    async findByIds(ids: string[], trx?: Knex.Transaction): Promise<T[]> {
        const results = await this.query(trx).whereIn('id', ids);
        return results.map((r: any) => this.mapToEntity(r));
    }

    /**
     * Find a single record by criteria
     */
    async findOne(criteria: Partial<any>, trx?: Knex.Transaction): Promise<T | null> {
        const result = await this.query(trx).where(this.mapCriteriaToDb(criteria)).first();
        return this.mapToEntity(result);
    }

    /**
     * Find all records matching criteria
     */
    async findAll(criteria?: Partial<any>, trx?: Knex.Transaction): Promise<T[]> {
        const query = this.query(trx);
        if (criteria) {
            query.where(this.mapCriteriaToDb(criteria));
        }
        const results = await query;
        return results.map((r: any) => this.mapToEntity(r));
    }

    /**
     * Find records with pagination, sorting, and filtering
     */
    async find(
        options: {
            filters?: FilterCondition[];
            sort?: SortParams | SortParams[];
            pagination?: PaginationParams;
        } = {},
        trx?: Knex.Transaction
    ): Promise<T[]> {
        let query = this.query(trx);

        if (options.filters) {
            query = applyFilters(query, options.filters);
        }

        if (options.sort) {
            query = applySort(query, options.sort);
        }

        if (options.pagination) {
            query = applyPagination(query, options.pagination);
        }

        const results = await query;
        return results.map((r: any) => this.mapToEntity(r));
    }

    /**
     * Find records with pagination and return paginated result
     */
    async findPaginated(
        options: {
            filters?: FilterCondition[];
            sort?: SortParams | SortParams[];
            pagination: PaginationParams;
        },
        trx?: Knex.Transaction
    ): Promise<PaginatedResult<T>> {
        let query = this.query(trx);

        if (options.filters) {
            query = applyFilters(query, options.filters);
        }

        if (options.sort) {
            query = applySort(query, options.sort);
        }

        const result = await getPaginatedResults<any>(query, options.pagination);

        return {
            data: result.data.map((r: any) => this.mapToEntity(r)),
            pagination: result.pagination,
        };
    }

    /**
     * Create a new record
     */
    async create(data: TCreate, trx?: Knex.Transaction): Promise<T> {
        const dbData = this.mapToDb(data);
        const [result] = await this.query(trx).insert(dbData).returning('*');
        return this.mapToEntity(result);
    }

    /**
     * Create multiple records
     */
    async createMany(data: TCreate[], trx?: Knex.Transaction): Promise<T[]> {
        const dbData = data.map((d) => this.mapToDb(d));
        const results = await this.query(trx).insert(dbData).returning('*');
        return results.map((r: any) => this.mapToEntity(r));
    }

    /**
     * Update a record by ID
     */
    async updateById(id: string, data: TUpdate, trx?: Knex.Transaction): Promise<T | null> {
        const dbData = this.mapToDb(data);
        const [result] = await this.query(trx)
            .where({ id })
            .update(dbData)
            .returning('*');
        return result ? this.mapToEntity(result) : null;
    }

    /**
     * Update records matching criteria
     */
    async update(
        criteria: Partial<any>,
        data: TUpdate,
        trx?: Knex.Transaction
    ): Promise<T[]> {
        const dbData = this.mapToDb(data);
        const results = await this.query(trx)
            .where(this.mapCriteriaToDb(criteria))
            .update(dbData)
            .returning('*');
        return results.map((r: any) => this.mapToEntity(r));
    }

    /**
     * Delete a record by ID
     */
    async deleteById(id: string, trx?: Knex.Transaction): Promise<boolean> {
        const count = await this.query(trx).where({ id }).delete();
        return count > 0;
    }

    /**
     * Delete records matching criteria
     */
    async delete(criteria: Partial<any>, trx?: Knex.Transaction): Promise<number> {
        return await this.query(trx).where(this.mapCriteriaToDb(criteria)).delete();
    }

    /**
     * Count records matching criteria
     */
    async count(criteria?: Partial<any>, trx?: Knex.Transaction): Promise<number> {
        const query = this.query(trx);
        if (criteria) {
            query.where(this.mapCriteriaToDb(criteria));
        }
        const [{ count }] = await query.count('* as count');
        return Number(count);
    }

    /**
     * Check if a record exists
     */
    async exists(criteria: Partial<any>, trx?: Knex.Transaction): Promise<boolean> {
        const count = await this.count(criteria, trx);
        return count > 0;
    }

    /**
     * Map database row to entity
     * Override in subclass if custom mapping is needed
     */
    protected mapToEntity(row: any): T {
        if (!row) return null as any;

        // Convert snake_case to camelCase
        const entity: any = {};
        for (const [key, value] of Object.entries(row)) {
            const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
            entity[camelKey] = value;
        }
        return entity as T;
    }

    /**
     * Map entity or input to database row
     * Override in subclass if custom mapping is needed
     */
    protected mapToDb(data: Partial<T> | TCreate | TUpdate): any {
        // Convert camelCase to snake_case
        const dbData: any = {};
        for (const [key, value] of Object.entries(data)) {
            const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
            dbData[snakeKey] = value;
        }
        return dbData;
    }

    /**
     * Map where/update criteria object keys from camelCase to snake_case
     */
    private mapCriteriaToDb(criteria: Partial<any>): any {
        const mapped: any = {};
        for (const [key, value] of Object.entries(criteria)) {
            const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
            mapped[snakeKey] = value;
        }
        return mapped;
    }
}

