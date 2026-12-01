import { usePage } from '@inertiajs/react';
import { UserMenu } from './UserMenu';
import { SidebarItem } from './SidebarItem';
import {
  LayoutDashboard,
  MessageSquare,
  Database,
  Bot,
  History,
  Users,
  Settings,
  Sparkles,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  icon: any;
  exact?: boolean;
  soon?: boolean;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/rags', label: 'RAG', icon: MessageSquare },
  { href: '/admin/knowledge-base', label: 'Knowledge Base', icon: Database },
  { href: '/admin/automation', label: 'Automation', icon: Bot },
  { href: '/admin/tasks', label: 'Task History', icon: History },
  { href: '/admin/users', label: 'Users', icon: Users, adminOnly: true },
  // { href: '/admin/settings', label: 'Settings', icon: Settings, soon: true },
];

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const { url, props } = usePage() as any;
  const user = props?.auth?.user;
  const isAdmin = user?.role === 'admin';

  return (
    <aside
      className={`
        hidden lg:flex flex-col shrink-0
        sticky top-0 h-screen self-start
        border-r border-slate-200 bg-white
        dark:border-slate-800 dark:bg-slate-900
        transition-[width] duration-200
        ${collapsed ? 'w-16' : 'w-60'}
      `}
    >
      <div className="flex h-14 items-center px-3 border-b-0 border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold leading-none truncate text-slate-900 dark:text-slate-100">
                AI Automator
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Admin Panel
              </p>
            </div>
          )}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          if (item.adminOnly && !isAdmin) return null;

          const active = item.exact
            ? url === item.href
            : url.startsWith(item.href);

          if (item.soon) {
            return <SoonItem key={item.href} {...item} collapsed={collapsed} />;
          }

          return (
            <SidebarItem
              key={item.href}
              {...item}
              active={active}
              collapsed={collapsed}
            />
          );
        })}
      </nav>

      <div className="border-t-0 border-slate-200 p-2 dark:border-slate-800">
        <UserMenu collapsed={collapsed} />
      </div>
    </aside>
  );
}

function SoonItem({
  label,
  icon: Icon,
  collapsed,
}: {
  label: string;
  icon: any;
  collapsed: boolean;
}) {
  return (
    <div
      className="group relative flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm font-medium cursor-not-allowed text-slate-400 dark:text-slate-600"
      title={collapsed ? `${label} (Soon)` : undefined}
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-md shrink-0 text-slate-400 dark:text-slate-600">
        <Icon className="h-4 w-4" />
      </span>
      {!collapsed && <span className="truncate flex-1">{label}</span>}
      {!collapsed && (
        <span className="text-[9px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-600 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
          Soon
        </span>
      )}
    </div>
  );
}