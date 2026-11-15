import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
    page: number;
    last_page: number;
    per_page: number;
    total: number;
    onPageChange: (page: number) => void;
    onPerPageChange: (perPage: string) => void;
    perPageOptions?: number[];
}

const DEFAULT_OPTIONS = [10, 20, 50, 100];

export function Pagination({
    page,
    last_page,
    per_page,
    total,
    onPageChange,
    onPerPageChange,
    perPageOptions = DEFAULT_OPTIONS,
}: PaginationProps) {
    // Kalau backend kirim per_page besar (mis. 1000000), anggap 10 (karena "Semua" dihapus)
    const effectivePerPage = per_page >= 1000000 ? 10 : per_page;

    const from = total === 0 ? 0 : (page - 1) * effectivePerPage + 1;
    const to = total === 0 ? 0 : Math.min(page * effectivePerPage, total);

    return (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
                Menampilkan{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {from}–{to}
                </span>{' '}
                dari{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {total}
                </span>{' '}
                data
            </p>

            <div className="flex items-center gap-2">
                <select
                    value={String(effectivePerPage)}
                    onChange={(e) => onPerPageChange(e.target.value)}
                    className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                    {perPageOptions.map((n) => (
                        <option key={n} value={n}>
                            {n}
                        </option>
                    ))}
                </select>

                <button
                    type="button"
                    onClick={() => onPageChange(page - 1)}
                    disabled={page <= 1}
                    className="h-8 w-8 flex items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                    title="Sebelumnya"
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>

                <span className="text-xs text-slate-600 dark:text-slate-400 font-mono px-1">
                    {page} / {last_page}
                </span>

                <button
                    type="button"
                    onClick={() => onPageChange(page + 1)}
                    disabled={page >= last_page}
                    className="h-8 w-8 flex items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                    title="Berikutnya"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}