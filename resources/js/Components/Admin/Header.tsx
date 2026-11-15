// resources/js/Components/Admin/Header.jsx

import { usePage } from '@inertiajs/react';
import {
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  Sun,
  Moon,
} from 'lucide-react';

const PAGE_TITLES = {
  '/admin': 'Dashboard',
  '/admin/rags': 'RAG Management',
  '/admin/tasks': 'Task History',
  '/admin/users': 'Users',
  '/admin/settings': 'Settings',
};

export function Header({
  sidebarCollapsed,
  onToggleSidebar,
  darkMode,
  onToggleDark,
}) {
  const { url } = usePage();
  const title =
    Object.entries(PAGE_TITLES).find(([path]) =>
      path === '/admin' ? url === path : url.startsWith(path)
    )?.[1] || 'Admin';

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/80 px-3 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/80 sm:px-4">
      <button
        onClick={onToggleSidebar}
        className="
          hidden lg:flex h-8 w-8 items-center justify-center rounded-md
          text-slate-600 hover:bg-slate-100 hover:text-slate-900
          transition-colors dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100
        "
        title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {sidebarCollapsed ? (
          <PanelLeftOpen className="h-4 w-4" />
        ) : (
          <PanelLeftClose className="h-4 w-4" />
        )}
      </button>

      <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
        {title}
      </h1>

      <div className="hidden sm:flex flex-1 max-w-sm ml-auto">
        {/* <div className="relative w-full">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari..."
            className="
              h-9 w-full rounded-md border border-slate-200 bg-slate-50 pl-9 pr-3
              text-sm text-slate-700 placeholder-slate-400
              outline-none transition-all
              focus:border-violet-500 focus:bg-white focus:ring-2 focus:ring-violet-500/20
              dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:placeholder-slate-500
              dark:focus:bg-slate-900
            "
          />
        </div> */}
      </div>

      <div className="flex items-center gap-0.5 ml-auto sm:ml-0">
        <button
          className="
            relative flex h-8 w-8 items-center justify-center rounded-md
            text-slate-600 hover:bg-slate-100 hover:text-slate-900
            transition-colors dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100
          "
          title="Notifications"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-violet-500" />
        </button>

        <button
          onClick={onToggleDark}
          className="
            flex h-8 w-8 items-center justify-center rounded-md
            text-slate-600 hover:bg-slate-100 hover:text-slate-900
            transition-colors dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100
          "
          title={darkMode ? 'Light mode' : 'Dark mode'}
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}