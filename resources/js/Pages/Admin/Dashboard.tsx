import { Head, usePage } from '@inertiajs/react';
import { Users, BookMarked, Zap } from 'lucide-react';
import { AdminLayout } from '../../Layouts/AdminLayout';

interface DashboardStats {
    total_users: number;
    total_rags: number;
    total_kb: number;
}

export default function Dashboard() {
    const { auth, stats } = usePage().props as { auth: any; stats?: DashboardStats };
    const name = auth?.user?.name || 'User';
    const isAdmin = auth?.user?.is_admin === true;

    const statCards = stats
        ? [
              { label: 'Total User', value: stats.total_users, icon: Users },
              { label: 'Total RAG', value: stats.total_rags, icon: BookMarked },
              { label: 'Automation Dijalankan', value: stats.total_kb, icon: Zap },
          ]
        : [];

    return (
        <AdminLayout>
            <Head title="Dashboard" />

            <div className="space-y-4">

                {/* Welcome */}
                <div className="flex items-center justify-start mb-10">
                    <div className="text-start">
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
                            Selamat datang, <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent">{name}</span>
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                            Semoga harimu menyenangkan.
                        </p>
                    </div>
                </div>

                {/* Summary — khusus admin */}
                {isAdmin && statCards.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {statCards.map((c) => (
                            <div
                                key={c.label}
                                className="rounded-lg border border-slate-200 bg-white p-4 transition-all hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                            {c.label}
                                        </p>
                                        <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100 truncate">
                                            {Number(c.value).toLocaleString('id-ID')}
                                        </p>
                                    </div>
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-sm">
                                        <c.icon className="h-4 w-4" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
