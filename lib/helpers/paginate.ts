export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: PaginationMeta;
}

export function parsePaginationParams(
  source: Request | URLSearchParams,
  options: { defaultLimit?: number; maxLimit?: number } = {}
): PaginationParams {
  const defaultLimit = options.defaultLimit ?? 10;
  const maxLimit = options.maxLimit ?? 50;

  const searchParams =
    source instanceof Request ? new URL(source.url).searchParams : source;

  const rawPage = Number(searchParams.get("page") || 1);
  const rawLimit = Number(searchParams.get("limit") || defaultLimit);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), maxLimit)
      : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function buildPaginationMeta(
  total: number,
  page: number,
  limit: number
): PaginationMeta {
  const safeTotal = Math.max(0, total);
  const totalPages = Math.max(1, Math.ceil(safeTotal / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);

  return {
    page: safePage,
    limit,
    total: safeTotal,
    totalPages,
    hasPrev: safePage > 1,
    hasNext: safePage < totalPages,
  };
}

interface PaginatableModel {
  countDocuments(filter: Record<string, unknown>): Promise<number>;
  find(filter: Record<string, unknown>): {
    select(fields: string): {
      sort(sort: Record<string, 1 | -1>): {
        skip(n: number): {
          limit(n: number): {
            lean(): Promise<unknown[]>;
          };
        };
      };
    };
  };
}

export async function paginateModel<T>(
  model: unknown,
  filter: Record<string, unknown>,
  options: {
    page: number;
    limit: number;
    select?: string;
    sort?: Record<string, 1 | -1>;
  }
): Promise<PaginatedResult<T>> {
  const m = model as PaginatableModel;
  const select = options.select ?? "";
  const sort = options.sort ?? { createdAt: -1 };
  const skip = (options.page - 1) * options.limit;

  const [total, data] = await Promise.all([
    m.countDocuments(filter),
    m.find(filter).select(select).sort(sort).skip(skip).limit(options.limit).lean(),
  ]);

  return {
    data: data as T[],
    pagination: buildPaginationMeta(total, options.page, options.limit),
  };
}
