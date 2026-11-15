import { useEffect } from 'react';
import { Link } from '@inertiajs/react';
import { Sparkles } from 'lucide-react';

export default function GuestLayout({ children }: { children: React.ReactNode }) {
    // Baca dark mode dari localStorage (di-set oleh dashboard).
    // Tidak ada toggle di sini — hanya baca.
    useEffect(() => {
        const stored = localStorage.getItem('admin-dark');
        const isDark =
            stored !== null
                ? stored === '1'
                : window.matchMedia('(prefers-color-scheme: dark)').matches;

        if (isDark) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, []);

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
            <div className="flex min-h-screen flex-col items-center justify-center p-4">
                {/* Logo */}
                <Link href="/" className="mb-6 flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg">
                        <Sparkles className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-center">
                        <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            AI Automator
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Admin Panel
                        </p>
                    </div>
                </Link>

                {/* Card */}
                <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    {children}
                </div>
            </div>
        </div>
    );
}