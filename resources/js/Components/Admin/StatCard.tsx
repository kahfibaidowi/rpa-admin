// resources/js/Components/Admin/StatCard.jsx

import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  ListChecks,
  CheckCircle,
} from 'lucide-react';

const ICONS = {
  revenue: DollarSign,
  users: Users,
  tasks: ListChecks,
  success: CheckCircle,
};

export function StatCard({ title, value, change, icon }) {
  const Icon = ICONS[icon];
  const isPositive = change >= 0;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 transition-all hover:shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100 truncate">
            {value}
          </p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-sm">
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        <span
          className={`
            flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-semibold
            ${isPositive
              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
              : 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400'
            }
          `}
        >
          {isPositive ? (
            <TrendingUp className="h-3 w-3" />
          ) : (
            <TrendingDown className="h-3 w-3" />
          )}
          {Math.abs(change)}%
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          vs bulan lalu
        </span>
      </div>
    </div>
  );
}