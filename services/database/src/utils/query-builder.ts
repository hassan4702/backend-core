import type { Knex } from 'knex';

/**
 * Pagination parameters
 */
export interface PaginationParams {
    page?: number;
    limit?: number;
    offset?: number;
}

/**
 * Pagination result
 */
export interface PaginatedResult<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasNext: boolean;
        hasPrevious: boolean;
    };
}

/**
 * Sort order
 */
export type SortOrder = 'asc' | 'desc';

/**
 * Sort parameters
 */
export interface SortParams {
    field: string;
    order?: SortOrder;
}

/**
 * Filter operator
 */
export type FilterOperator =
    | 'eq'      // equal
    | 'ne'      // not equal
    | 'gt'      // greater than
    | 'gte'     // greater than or equal
    | 'lt'      // less than
    | 'lte'     // less than or equal
    | 'like'    // like pattern
    | 'ilike'   // case-insensitive like
    | 'in'      // in array
    | 'notIn'   // not in array
    | 'isNull'  // is null
    | 'notNull'; // is not null

/**
 * Filter condition
 */
export interface FilterCondition {
    field: string;
    operator: FilterOperator;
    value?: any;
}

/**
 * Apply pagination to a query
 */
export function applyPagination(
    query: Knex.QueryBuilder,
    params: PaginationParams
): Knex.QueryBuilder {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 10));
    const offset = params.offset ?? (page - 1) * limit;

    return query.limit(limit).offset(offset);
}

/**
 * Apply sorting to a query
 */
export function applySort(
    query: Knex.QueryBuilder,
    sorts: SortParams | SortParams[]
): Knex.QueryBuilder {
    const sortArray = Array.isArray(sorts) ? sorts : [sorts];

    for (const sort of sortArray) {
        query.orderBy(sort.field, sort.order || 'asc');
    }

    return query;
}

/**
 * Apply filters to a query
 */
export function applyFilters(
    query: Knex.QueryBuilder,
    filters: FilterCondition[]
): Knex.QueryBuilder {
    for (const filter of filters) {
        switch (filter.operator) {
            case 'eq':
                query.where(filter.field, '=', filter.value);
                break;
            case 'ne':
                query.where(filter.field, '!=', filter.value);
                break;
            case 'gt':
                query.where(filter.field, '>', filter.value);
                break;
            case 'gte':
                query.where(filter.field, '>=', filter.value);
                break;
            case 'lt':
                query.where(filter.field, '<', filter.value);
                break;
            case 'lte':
                query.where(filter.field, '<=', filter.value);
                break;
            case 'like':
                query.where(filter.field, 'like', filter.value);
                break;
            case 'ilike':
                query.where(filter.field, 'ilike', filter.value);
                break;
            case 'in':
                query.whereIn(filter.field, filter.value);
                break;
            case 'notIn':
                query.whereNotIn(filter.field, filter.value);
                break;
            case 'isNull':
                query.whereNull(filter.field);
                break;
            case 'notNull':
                query.whereNotNull(filter.field);
                break;
        }
    }

    return query;
}

/**
 * Get paginated results with total count
 */
export async function getPaginatedResults<T>(
    query: Knex.QueryBuilder,
    params: PaginationParams
): Promise<PaginatedResult<T>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 10));

    // Clone query for count
    const countQuery = query.clone().clearSelect().clearOrder().count('* as total');
    const [{ total }] = await countQuery;
    const totalCount = Number(total);

    // Apply pagination to original query
    const data = await applyPagination(query, { page, limit });

    const totalPages = Math.ceil(totalCount / limit);

    return {
        data: data as T[],
        pagination: {
            page,
            limit,
            total: totalCount,
            totalPages,
            hasNext: page < totalPages,
            hasPrevious: page > 1,
        },
    };
}

/**
 * Build a search query with multiple fields
 */
export function applySearch(
    query: Knex.QueryBuilder,
    searchTerm: string,
    fields: string[]
): Knex.QueryBuilder {
    if (!searchTerm || fields.length === 0) {
        return query;
    }

    query.where((builder) => {
        for (const field of fields) {
            builder.orWhere(field, 'ilike', `%${searchTerm}%`);
        }
    });

    return query;
}

