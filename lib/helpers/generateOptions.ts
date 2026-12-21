import type { NextRequest } from "next/server";

export interface PaginationOptions {
  page: number;
  limit: number;
  sort: Record<string, 1 | -1>;
  customLabels: {
    docs: string;
    totalDocs: string;
  };
}

export default function generateOptions(
  req: NextRequest,
  sort: Record<string, 1 | -1> = { createdAt: -1 }
): PaginationOptions {
  const searchParams = req.nextUrl.searchParams;
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const count = Math.min(100, Math.max(1, Number(searchParams.get("count")) || 10));

  return {
    page,
    limit: count,
    sort,
    customLabels: { docs: "data", totalDocs: "totalData" },
  };
}
