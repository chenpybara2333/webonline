import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  basePath?: string;
  searchParams?: Record<string, string | undefined>;
}

type PageToken = number | "ellipsis-start" | "ellipsis-end";

function buildPageHref(
  basePath: string,
  searchParams: Record<string, string | undefined> | undefined,
  page: number
): string {
  const sp = new URLSearchParams();
  if (searchParams) {
    for (const [key, value] of Object.entries(searchParams)) {
      if (value !== undefined && value !== "") {
        sp.set(key, value);
      }
    }
  }
  if (page > 1) {
    sp.set("page", String(page));
  } else {
    sp.delete("page");
  }
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

function getPageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis-end", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis-start",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis-start",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis-end",
    totalPages,
  ];
}

export function Pagination({
  currentPage,
  totalPages,
  totalCount,
  basePath = "/",
  searchParams,
}: PaginationProps) {
  const safeTotalPages = Math.max(1, Math.floor(totalPages));
  const safePage = Math.min(
    safeTotalPages,
    Math.max(1, Math.floor(currentPage))
  );
  const tokens = getPageTokens(safePage, safeTotalPages);
  const hasPrev = safePage > 1;
  const hasNext = safePage < safeTotalPages;

  return (
    <nav
      aria-label="帖子分页导航"
      className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-zinc-200/90 bg-white px-4 py-3.5 sm:flex-row dark:border-zinc-800 dark:bg-zinc-900/80"
    >
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        第{" "}
        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
          {safePage}
        </span>{" "}
        / {safeTotalPages} 页 · 共{" "}
        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
          {totalCount}
        </span>{" "}
        篇帖子
      </p>

      {safeTotalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {hasPrev ? (
            <Link
              href={buildPageHref(basePath, searchParams, safePage - 1)}
              rel="prev"
              aria-label="上一页"
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-indigo-700 dark:hover:text-indigo-400"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              上一页
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="inline-flex cursor-not-allowed items-center gap-1 rounded-xl border border-zinc-200/70 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-400 dark:border-zinc-800/70 dark:bg-zinc-950/60 dark:text-zinc-600"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              上一页
            </span>
          )}

          <div className="flex items-center gap-1">
            {tokens.map((token) => {
              if (typeof token !== "number") {
                return (
                  <span
                    key={token}
                    aria-hidden="true"
                    className="px-1.5 text-xs text-zinc-400 select-none dark:text-zinc-500"
                  >
                    …
                  </span>
                );
              }

              if (token === safePage) {
                return (
                  <span
                    key={token}
                    aria-current="page"
                    className="inline-flex h-8 min-w-8 items-center justify-center rounded-xl bg-indigo-600 px-2.5 text-xs font-semibold text-white shadow-xs"
                  >
                    {token}
                  </span>
                );
              }

              return (
                <Link
                  key={token}
                  href={buildPageHref(basePath, searchParams, token)}
                  aria-label={`第 ${token} 页`}
                  className="inline-flex h-8 min-w-8 items-center justify-center rounded-xl border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-indigo-700 dark:hover:text-indigo-400"
                >
                  {token}
                </Link>
              );
            })}
          </div>

          {hasNext ? (
            <Link
              href={buildPageHref(basePath, searchParams, safePage + 1)}
              rel="next"
              aria-label="下一页"
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-indigo-700 dark:hover:text-indigo-400"
            >
              下一页
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="inline-flex cursor-not-allowed items-center gap-1 rounded-xl border border-zinc-200/70 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-400 dark:border-zinc-800/70 dark:bg-zinc-950/60 dark:text-zinc-600"
            >
              下一页
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      )}
    </nav>
  );
}
