"use client";

import { IconChevronLeft, IconChevronRight } from "./icons";

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  const base =
    "inline-flex h-8 w-8 items-center justify-center rounded-md border border-ink-200 bg-surface text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-900 disabled:cursor-not-allowed disabled:border-ink-100 disabled:text-ink-300";
  return (
    <nav className="flex items-center gap-2" aria-label="Paginación">
      <button
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page <= 1}
        className={base}
        aria-label="Página anterior"
      >
        <IconChevronLeft size={16} />
      </button>
      <span className="tnum whitespace-nowrap text-[13px] text-ink-500">
        <span className="font-medium text-ink-900">{page}</span> de {totalPages}
      </span>
      <button
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        disabled={page >= totalPages}
        className={base}
        aria-label="Página siguiente"
      >
        <IconChevronRight size={16} />
      </button>
    </nav>
  );
}
