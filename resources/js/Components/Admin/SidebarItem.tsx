// resources/js/Components/Admin/SidebarItem.jsx

import { Link } from '@inertiajs/react';

export function SidebarItem({
  href,
  label,
  icon: Icon,
  active,
  collapsed,
}) {
  return (
    <Link
      href={href}
      className={`
        group relative flex items-center gap-2.5 rounded-md px-2 py-1.5
        text-sm font-medium transition-all duration-200
        ${active
          ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
        }
      `}
      title={collapsed ? label : undefined}
    >
      <span
        className={`
          flex h-7 w-7 items-center justify-center rounded-md shrink-0 transition-colors
          ${active
            ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-sm'
            : 'text-slate-500 dark:text-slate-500'
          }
        `}
      >
        <Icon className="h-4 w-4" />
      </span>
      {!collapsed && (
        <span className="truncate">{label}</span>
      )}
    </Link>
  );
}