interface PaginationProps {
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

export default function Pagination({ page, pages, total, pageSize, onPageChange, onPageSizeChange }: PaginationProps) {
  if (pages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  const pageNumbers: number[] = [];
  const maxShown = 5;
  let from = Math.max(1, page - Math.floor(maxShown / 2));
  const to = Math.min(pages, from + maxShown - 1);
  from = Math.max(1, to - maxShown + 1);
  for (let i = from; i <= to; i++) pageNumbers.push(i);

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-xs text-slate-500">
        Showing <span className="font-semibold text-slate-300">{start}–{end}</span> of{' '}
        <span className="font-semibold text-slate-300">{total}</span> results
      </p>
      <div className="flex items-center gap-1">
        {onPageSizeChange && (
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="mr-2 rounded-lg border border-navy-600 bg-navy-800 px-2 py-1.5 text-xs text-slate-300 focus:outline-none"
          >
            {[10, 20, 50, 100].map((s) => (
              <option key={s} value={s}>
                {s} / page
              </option>
            ))}
          </select>
        )}
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="rounded-lg border border-navy-600 bg-navy-800 px-3 py-1.5 text-sm text-slate-300 transition-colors hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          ‹ Prev
        </button>
        {pageNumbers.map((p) => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              p === page
                ? 'bg-royal-500 text-white shadow-glow'
                : 'border border-navy-600 bg-navy-800 text-slate-300 hover:bg-navy-700'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          className="rounded-lg border border-navy-600 bg-navy-800 px-3 py-1.5 text-sm text-slate-300 transition-colors hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next ›
        </button>
      </div>
    </div>
  );
}

