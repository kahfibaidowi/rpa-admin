import { Head, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AdminLayout } from '../../../Layouts/AdminLayout';
import { ConfirmDialog } from '../../../Components/Admin/ConfirmDialog';
import { Toast, ToastType } from '../../../Components/Admin/Toast';
import { Pagination } from '../../../Components/Admin/Pagination';
import { apiFetch, handleAuthError } from '../../../lib/api';
import { Eye, Trash2, Loader2, MoreVertical, X, Ban } from 'lucide-react';

interface TaskItem {
    id: string;
    user_id: number | null;
    user_name: string | null;
    goal: string;
    url: string | null;
    agent: string | null;
    status: string;
    progress: any | null;
    result: any | null;
    error: string | null;
    selected_rag: { id?: number; name?: string; prompt?: string; owner?: string } | null;
    started_at: string | null;
    completed_at: string | null;
    created_at: string;
}

interface Owner {
    id: number;
    name: string;
}

interface Filters {
    per_page: string;
    page: number;
    last_page: number;
    total: number;
    q: string;
    status: string;
    user: string;
}

const DEFAULT_FILTERS: Filters = {
    per_page: '10',
    page: 1,
    last_page: 1,
    total: 0,
    q: '',
    status: '',
    user: '',
};

const STATUS_OPTIONS = ['queued', 'running', 'done', 'error', 'cancelled'];

const STATUS_META: Record<string, { label: string; cls: string }> = {
    queued: {
        label: 'Queued',
        cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900',
    },
    running: {
        label: 'Running',
        cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900',
    },
    done: {
        label: 'Done',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900',
    },
    error: {
        label: 'Error',
        cls: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900',
    },
    cancelled: {
        label: 'Cancelled',
        cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
    },
};

function StatusBadge({ status }: { status: string }) {
    const meta = STATUS_META[status] ?? {
        label: status,
        cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
    };

    return (
        <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.cls}`}>
            {status === 'running' && <Loader2 className="w-3 h-3 animate-spin" />}
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {meta.label}
        </span>
    );
}

function formatDuration(startedAt: string | null, completedAt: string | null): string {
    if (!startedAt || !completedAt) return '—';
    const ms = new Date(completedAt).getTime() - new Date(startedAt).getTime();
    if (!Number.isFinite(ms) || ms < 0) return '—';
    const totalSec = Math.round(ms / 1000);
    if (totalSec < 60) return `${totalSec}s`;
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}m ${s}s`;
}

function formatDateTime(value: string | null): string {
    if (!value) return '—';
    return new Date(value).toLocaleString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
}

function OwnerBadge({ name }: { name: string | null }) {
    return (
        <span className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700">
            {name || '—'}
        </span>
    );
}

export default function TaskHistoryIndex() {
    const { auth } = usePage().props as any;
    const isAdmin = auth?.user?.is_admin === true;
    const currentUserId = auth?.user?.id;

    const [tasks, setTasks] = useState<TaskItem[]>([]);
    const [owners, setOwners] = useState<Owner[]>([]);
    const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
    const [searchInput, setSearchInput] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const [detailTarget, setDetailTarget] = useState<TaskItem | null>(null);
    const [cancelTarget, setCancelTarget] = useState<TaskItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);
    const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(null);

    // Dropdown aksi — posisi via portal (pola sama dengan menu RAG)
    const [actionOpen, setActionOpen] = useState<{ id: string; x: number; y: number } | null>(null);

    // Load owners (admin only) — fetch dari /api/users
    useEffect(() => {
        if (!isAdmin) return;
        (async () => {
            const { ok, status, data } = await apiFetch<{ data: Owner[] }>(
                '/api/users?role=user&per_page=1000'
            );
            if (handleAuthError(status)) return;
            if (ok) setOwners(data.data || []);
        })();
    }, [isAdmin]);

    // Debounce search
    useEffect(() => {
        const t = setTimeout(() => {
            setFilters((f) => ({ ...f, q: searchInput, page: 1 }));
        }, 500);
        return () => clearTimeout(t);
    }, [searchInput]);

    const loadTasks = useCallback(async () => {
        setIsLoading(true);
        const params = new URLSearchParams();
        params.set('per_page', filters.per_page);
        params.set('page', String(filters.page));
        if (filters.q) params.set('q', filters.q);
        if (filters.status) params.set('status', filters.status);
        if (isAdmin && filters.user) params.set('user', filters.user);

        const { ok, status, data } = await apiFetch<{
            data: TaskItem[];
            page: number;
            last_page: number;
            per_page: number;
            total: number;
        }>(`/api/tasks?${params.toString()}`);

        if (handleAuthError(status)) return;

        if (ok) {
            setTasks(data.data || []);
            setFilters((f) => ({
                ...f,
                page: data.page,
                last_page: data.last_page,
                total: data.total,
                per_page: String(data.per_page),
            }));
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Gagal memuat task.' });
        }
        setIsLoading(false);
    }, [filters.per_page, filters.page, filters.q, filters.status, filters.user, isAdmin]);

    useEffect(() => { loadTasks(); }, [loadTasks]);

    async function handleCancelConfirm() {
        if (!cancelTarget) return;
        const { ok, status, data } = await apiFetch('/api/admin/automation/cancel', {
            method: 'POST',
            body: JSON.stringify({ id: cancelTarget.id }),
        });
        if (handleAuthError(status)) return;
        setCancelTarget(null);
        if (ok) {
            setToast({ type: 'success', message: `Task ${cancelTarget.id} dibatalkan.` });
            loadTasks();
        } else {
            setToast({ type: 'error', message: (data as any)?.error || 'Gagal membatalkan task.' });
        }
    }

    async function handleDeleteConfirm() {
        if (!deleteTarget) return;
        const { ok, status, data } = await apiFetch(`/api/tasks/${deleteTarget.id}`, {
            method: 'DELETE',
        });
        if (handleAuthError(status)) return;
        setDeleteTarget(null);
        if (ok) {
            setToast({ type: 'success', message: data.message || 'Task berhasil dihapus.' });
            loadTasks();
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Gagal menghapus task.' });
        }
    }

    const selectClass = "h-9 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200";
    const actionTriggerClass = "w-8 h-8 flex items-center justify-center rounded-md bg-slate-100 text-slate-600 cursor-pointer hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100 transition-colors";
    const colCount = isAdmin ? 7 : 6;

    return (
        <AdminLayout>
            <Head title="Task History" />
            <div className="space-y-4">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">Task History</h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {isAdmin
                            ? 'Riwayat semua task automation semua user'
                            : 'Riwayat task automation Anda'}
                    </p>
                </div>

                {/* Filter — admin: user, status, search (2 kolom). User: status, search (2 kolom) */}
                {isAdmin ? (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <select
                            value={filters.user}
                            onChange={(e) => setFilters((f) => ({ ...f, user: e.target.value, page: 1 }))}
                            className={selectClass}
                        >
                            <option value="">Semua user</option>
                            {owners.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                        </select>

                        <select
                            value={filters.status}
                            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
                            className={selectClass}
                        >
                            <option value="">Semua status</option>
                            {STATUS_OPTIONS.map((s) => (
                                <option key={s} value={s}>
                                    {STATUS_META[s]?.label ?? s}
                                </option>
                            ))}
                        </select>

                        <div className="sm:col-span-2">
                            <input
                                type="text"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Cari goal..."
                                className={`${selectClass} w-full`}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                            value={filters.status}
                            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
                            className={selectClass}
                        >
                            <option value="">Semua status</option>
                            {STATUS_OPTIONS.map((s) => (
                                <option key={s} value={s}>
                                    {STATUS_META[s]?.label ?? s}
                                </option>
                            ))}
                        </select>

                        <div className="sm:col-span-2">
                            <input
                                type="text"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Cari goal..."
                                className={`${selectClass} w-full`}
                            />
                        </div>
                    </div>
                )}

                {/* Table */}
                <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">ID</th>
                                    {isAdmin && (
                                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">User</th>
                                    )}
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Goal</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Status</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Durasi</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Waktu</th>
                                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading && (
                                    <tr><td colSpan={colCount} className="px-4 py-12 text-center text-sm text-slate-500">
                                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />Memuat...
                                    </td></tr>
                                )}
                                {!isLoading && tasks.length === 0 && (
                                    <tr><td colSpan={colCount} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">Belum ada task.</td></tr>
                                )}
                                {!isLoading && tasks.map((t) => (
                                    <tr key={t.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="px-4 py-1.5">
                                            <span
                                                className="font-mono text-xs text-slate-700 dark:text-slate-300 inline-block max-w-[130px] truncate align-middle"
                                                title={t.id}
                                            >
                                                {t.id}
                                            </span>
                                        </td>
                                        {isAdmin && (
                                            <td className="px-4 py-1.5">
                                                <OwnerBadge name={t.user_name} />
                                            </td>
                                        )}
                                        <td className="px-4 py-1.5 text-slate-700 dark:text-slate-300 max-w-xs truncate" title={t.goal}>
                                            {t.goal}
                                        </td>
                                        <td className="px-4 py-1.5">
                                            <StatusBadge status={t.status} />
                                        </td>
                                        <td className="px-4 py-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
                                            {formatDuration(t.started_at, t.completed_at)}
                                        </td>
                                        <td className="px-4 py-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
                                            {formatDateTime(t.created_at)}
                                        </td>
                                        <td className="px-4 py-1.5">
                                            <div className="flex justify-end">
                                                <button
                                                    onClick={(e) => {
                                                        const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                                                        setActionOpen(
                                                            actionOpen?.id === t.id
                                                                ? null
                                                                : { id: t.id, x: rect.right, y: rect.bottom + 4 }
                                                        );
                                                    }}
                                                    className={actionTriggerClass}
                                                    title="Aksi"
                                                    aria-label="Aksi"
                                                >
                                                    <MoreVertical className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pagination */}
                <div className="px-1 pt-3">
                    <Pagination
                        page={filters.page}
                        last_page={filters.last_page}
                        per_page={Number(filters.per_page)}
                        total={filters.total}
                        onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
                        onPerPageChange={(v) => setFilters((f) => ({ ...f, per_page: v, page: 1 }))}
                    />
                </div>
            </div>

            {/* Dropdown aksi — portal ke body (pola sama dengan menu RAG) */}
            {actionOpen && (() => {
                const task = tasks.find((t) => t.id === actionOpen.id);
                if (!task) return null;
                const canCancel = task.status === 'queued' || task.status === 'running';

                return createPortal(
                    <>
                        <div className="fixed inset-0 z-[90]" onClick={() => setActionOpen(null)} />
                        <div
                            className="fixed z-[100] w-44 rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
                            style={{
                                top: actionOpen.y,
                                left: actionOpen.x - 176,
                            }}
                        >
                            <button
                                onClick={() => { setActionOpen(null); setDetailTarget(task); }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                            >
                                <Eye className="w-3.5 h-3.5" />
                                Lihat Detail
                            </button>

                            {canCancel && (
                                <button
                                    onClick={() => { setActionOpen(null); setCancelTarget(task); }}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-xs text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/30 cursor-pointer"
                                >
                                    <Ban className="w-3.5 h-3.5" />
                                    Cancel
                                </button>
                            )}

                            {isAdmin && (
                                <>
                                    <div className="my-1 h-px bg-slate-200 dark:bg-slate-800" />
                                    <button
                                        onClick={() => { setActionOpen(null); setDeleteTarget(task); }}
                                        className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30 cursor-pointer"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        Hapus
                                    </button>
                                </>
                            )}
                        </div>
                    </>,
                    document.body
                );
            })()}

            {/* Detail Modal */}
            {detailTarget && (
                <div
                    className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={(e) => { if (e.target === e.currentTarget) setDetailTarget(null); }}
                >
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col">
                        <div className="flex items-start justify-between p-4 border-b border-slate-200 dark:border-slate-800">
                            <div className="min-w-0">
                                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-mono truncate" title={detailTarget.id}>
                                    {detailTarget.id}
                                </h3>
                                <div className="mt-1.5">
                                    <StatusBadge status={detailTarget.status} />
                                </div>
                            </div>
                            <button
                                onClick={() => setDetailTarget(null)}
                                className="w-8 h-8 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-4 overflow-y-auto space-y-3">
                            {isAdmin && (
                                <div>
                                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">User</p>
                                    <OwnerBadge name={detailTarget.user_name} />
                                </div>
                            )}

                            <div>
                                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Goal</p>
                                <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{detailTarget.goal}</p>
                            </div>

                            {detailTarget.url && (
                                <div>
                                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">URL</p>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 font-mono break-all">{detailTarget.url}</p>
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Started</p>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 font-mono">{formatDateTime(detailTarget.started_at)}</p>
                                </div>
                                <div>
                                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Completed</p>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 font-mono">{formatDateTime(detailTarget.completed_at)}</p>
                                </div>
                                <div>
                                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Durasi</p>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 font-mono">{formatDuration(detailTarget.started_at, detailTarget.completed_at)}</p>
                                </div>
                            </div>

                            {detailTarget.selected_rag?.name && (
                                <div>
                                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Selected RAG</p>
                                    <p className="text-xs text-slate-600 dark:text-slate-400">{detailTarget.selected_rag.name}</p>
                                </div>
                            )}

                            <div>
                                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Agent</p>
                                <p className="text-xs text-slate-600 dark:text-slate-400 font-mono capitalize">{detailTarget.agent ?? 'hermes'}</p>
                            </div>

                            {detailTarget.result != null && (
                                <div>
                                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Result</p>
                                    <pre className="text-xs bg-slate-50 dark:bg-slate-950 rounded-md p-2.5 overflow-x-auto max-h-64 overflow-y-auto font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                                        {JSON.stringify(detailTarget.result, null, 2)}
                                    </pre>
                                </div>
                            )}

                            {detailTarget.error && (
                                <div>
                                    <p className="text-xs font-semibold text-red-700 dark:text-red-400 mb-1">Error</p>
                                    <pre className="text-xs bg-red-50 dark:bg-red-950/30 rounded-md p-2.5 overflow-x-auto whitespace-pre-wrap font-mono text-red-700 dark:text-red-300">
                                        {detailTarget.error}
                                    </pre>
                                </div>
                            )}

                            {detailTarget.progress != null && (
                                <div>
                                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Progress</p>
                                    <pre className="text-xs bg-slate-50 dark:bg-slate-950 rounded-md p-2.5 overflow-x-auto max-h-64 overflow-y-auto font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                                        {JSON.stringify(detailTarget.progress, null, 2)}
                                    </pre>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Cancel Confirm */}
            {cancelTarget && (
                <ConfirmDialog
                    title="Cancel Task"
                    message={`Yakin batalkan task "${cancelTarget.id}"? Task yang sedang berjalan akan dihentikan.`}
                    confirmText="Cancel Task"
                    confirmDanger
                    onConfirm={handleCancelConfirm}
                    onCancel={() => setCancelTarget(null)}
                />
            )}

            {/* Delete Confirm */}
            {deleteTarget && (
                <ConfirmDialog
                    title="Hapus Task"
                    message={`Yakin hapus task "${deleteTarget.id}"? Tindakan ini tidak bisa dibatalkan.`}
                    confirmText="Hapus"
                    confirmDanger
                    onConfirm={handleDeleteConfirm}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}

            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
        </AdminLayout>
    );
}
