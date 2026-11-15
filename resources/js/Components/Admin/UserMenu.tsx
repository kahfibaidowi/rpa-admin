import { usePage, Link } from '@inertiajs/react';
import { useState, useRef, useEffect } from 'react';
import { LogOut, User, Settings, ChevronsUpDown } from 'lucide-react';

export function UserMenu({ collapsed }: { collapsed: boolean }) {
    const { auth } = usePage().props as any;
    const [open, setOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const user = auth?.user || { name: 'Admin', email: 'admin@example.com' };
    const initials = user.name
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    /**
     * Logout via form POST biasa (bukan Inertia) agar redirect ke landing
     * dirender sebagai full page, bukan di dalam layout Inertia.
     */
    function handleLogout() {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = '/logout';

        const csrf = document.createElement('input');
        csrf.type = 'hidden';
        csrf.name = '_token';
        csrf.value =
            (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '';
        form.appendChild(csrf);

        document.body.appendChild(form);
        form.submit();
    }

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={() => setOpen(!open)}
                className={`
                    flex w-full items-center gap-2 rounded-md p-1.5
                    hover:bg-slate-100 transition-colors
                    dark:hover:bg-slate-800
                    ${collapsed ? 'justify-center' : ''}
                `}
            >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-xs font-bold text-white shrink-0">
                    {initials}
                </div>
                {!collapsed && (
                    <>
                        <div className="flex-1 min-w-0 text-left">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate leading-tight">
                                {user.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                                {user.email}
                            </p>
                        </div>
                        <ChevronsUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                    </>
                )}
            </button>

            {open && (
                <div
                    className={`
                        absolute z-50 rounded-lg border border-slate-200 bg-white shadow-lg
                        dark:border-slate-800 dark:bg-slate-900
                        ${collapsed ? 'left-full ml-2 bottom-0 w-44' : 'bottom-full mb-2 w-full'}
                    `}
                >
                    <div className="p-1">
                        <Link
                            href="/profile"
                            onClick={() => setOpen(false)}
                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                            <User className="h-3.5 w-3.5" /> Profil
                        </Link>

                        <button
                            onClick={() => {
                                setOpen(false);
                                /* nanti: settings */
                            }}
                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                            <Settings className="h-3.5 w-3.5" /> Settings
                        </button>

                        <div className="my-1 h-px bg-slate-200 dark:bg-slate-800" />

                        <button
                            onClick={handleLogout}
                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                        >
                            <LogOut className="h-3.5 w-3.5" /> Logout
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}