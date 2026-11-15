import { Head, Link, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AdminLayout } from '../../../Layouts/AdminLayout';
import { ConfirmDialog } from '../../../Components/Admin/ConfirmDialog';
import { Toast, ToastType } from '../../../Components/Admin/Toast';
import { Pagination } from '../../../Components/Admin/Pagination';
import { apiFetch, handleAuthError } from '../../../lib/api';
import { Pencil, Trash2, Eye, EyeOff, Plus, Copy, ChevronDown, Loader2, MoreVertical } from 'lucide-react';

interface RagItem {
    id: number;
    user_id: number | null;
    user_name: string | null;
    name: string;
    domain: string;
    prompt: string;
    description: string | null;
    is_active: number;
    is_global: boolean;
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
    domain: string;
    user_id: string;
    is_active: string;
}

const DEFAULT_FILTERS: Filters = {
    per_page: '10',
    page: 1,
    last_page: 1,
    total: 0,
    q: '',
    domain: '',
    user_id: '',
    is_active: '',
};

export default function RagsIndex() {
    const { auth } = usePage().props as any;
    const isAdmin = auth?.user?.is_admin === true;
    const currentUserId = auth?.user?.id;

    const [rags, setRags] = useState<RagItem[]>([]);
    const [owners, setOwners] = useState<Owner[]>([]);
    const [domains, setDomains] = useState<string[]>([]);
    const [domainsLoading, setDomainsLoading] = useState(false);

    const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
    const [searchInput, setSearchInput] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const [deleteTarget, setDeleteTarget] = useState<RagItem | null>(null);
    const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(null);
    const [addOpen, setAddOpen] = useState(false);

    // Dropdown aksi — posisi via portal
    const [actionOpen, setActionOpen] = useState<{ id: number; x: number; y: number } | null>(null);

    useEffect(() => {
        if (!isAdmin) return;
        (async () => {
            const { ok, status, data } = await apiFetch<{ data: Owner[] }>(
                '/api/users?per_page=1000&role=user'
            );
            if (handleAuthError(status)) return;
            if (ok) setOwners(data.data || []);
        })();
    }, [isAdmin]);

    useEffect(() => {
        const t = setTimeout(() => {
            setFilters((f) => ({ ...f, q: searchInput, page: 1 }));
        }, 500);
        return () => clearTimeout(t);
    }, [searchInput]);

    useEffect(() => {
        setFilters((f) => ({ ...f, domain: '', page: 1 }));
        setDomains([]);

        (async () => {
            setDomainsLoading(true);
            const params = new URLSearchParams();
            if (isAdmin && filters.user_id) params.set('user', filters.user_id);

            const { ok, status, data } = await apiFetch<{ domains: string[] }>(
                `/api/rags/type/domains?${params.toString()}`
            );
            if (handleAuthError(status)) return;
            if (ok) setDomains(data.domains || []);
            setDomainsLoading(false);
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters.user_id, isAdmin]);

    const loadRags = useCallback(async () => {
        setIsLoading(true);
        const params = new URLSearchParams();
        params.set('per_page', filters.per_page);
        params.set('page', String(filters.page));
        if (filters.q) params.set('q', filters.q);
        if (filters.domain) params.set('domain', filters.domain);
        if (isAdmin && filters.user_id) params.set('user', filters.user_id);
        if (filters.is_active) params.set('is_active', filters.is_active);

        const { ok, status, data } = await apiFetch<{
            data: RagItem[];
            page: number;
            last_page: number;
            per_page: number;
            total: number;
        }>(`/api/rags?${params.toString()}`);

        if (handleAuthError(status)) return;

        if (ok) {
            setRags(data.data || []);
            setFilters((f) => ({
                ...f,
                page: data.page,
                last_page: data.last_page,
                total: data.total,
                per_page: String(data.per_page),
            }));
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Gagal memuat RAG.' });
        }
        setIsLoading(false);
    }, [filters.per_page, filters.page, filters.q, filters.domain, filters.user_id, filters.is_active, isAdmin]);

    useEffect(() => { loadRags(); }, [loadRags]);

    async function handleToggle(rag: RagItem) {
        const { ok, status, data } = await apiFetch(`/api/rags/${rag.id}/toggle`, { method: 'POST' });
        if (handleAuthError(status)) return;
        if (ok) {
            setToast({ type: 'success', message: data.message });
            loadRags();
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Gagal mengubah status.' });
        }
    }

    async function handleDeleteConfirm() {
        if (!deleteTarget) return;
        const { ok, status, data } = await apiFetch(`/api/rags/${deleteTarget.id}`, { method: 'DELETE' });
        if (handleAuthError(status)) return;
        setDeleteTarget(null);
        if (ok) {
            setToast({ type: 'success', message: data.message });
            loadRags();
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Gagal menghapus RAG.' });
        }
    }

    return (
        <AdminLayout>
            <Head title="RAG Management" />
            <div className="space-y-4">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            RAG Management
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {isAdmin
                                ? 'Kelola template RAG global dan semua RAG user'
                                : 'Kelola template RAG Anda'}
                        </p>
                    </div>

                    {isAdmin ? (
                        <Link
                            href="/admin/rags/create"
                            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-medium shadow-sm hover:shadow-md transition-all"
                        >
                            <Plus className="w-4 h-4" />
                            Buat Template
                        </Link>
                    ) : (
                        <div className="relative">
                            <button
                                onClick={() => setAddOpen((v) => !v)}
                                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-medium shadow-sm hover:shadow-md transition-all"
                            >
                                <Plus className="w-4 h-4" />
                                Tambah RAG
                                <ChevronDown className="w-3 h-3" />
                            </button>

                            {addOpen && (
                                <>
                                    <div className="fixed inset-0 z-30" onClick={() => setAddOpen(false)} />
                                    <div className="absolute right-0 mt-1 w-56 z-40 rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
                                        <Link
                                            href="/admin/rags/create"
                                            className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                        >
                                            <Plus className="w-4 h-4" />
                                            Input Manual
                                        </Link>
                                        <Link
                                            href="/admin/rags/copy"
                                            className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                        >
                                            <Copy className="w-4 h-4" />
                                            Copy dari Template
                                        </Link>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Filter */}
                {isAdmin ? (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <select
                            value={filters.user_id}
                            onChange={(e) => setFilters((f) => ({ ...f, user_id: e.target.value, page: 1 }))}
                            className="h-9 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <option value="">Semua user</option>
                            <option value="global">Global (Template Only)</option>
                            {owners.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                        </select>

                        <select
                            value={filters.domain}
                            onChange={(e) => setFilters((f) => ({ ...f, domain: e.target.value, page: 1 }))}
                            disabled={domainsLoading}
                            className="h-9 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 disabled:opacity-50"
                        >
                            <option value="">{domainsLoading ? 'Memuat...' : 'Semua domain'}</option>
                            {domains.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>

                        <select
                            value={filters.is_active}
                            onChange={(e) => setFilters((f) => ({ ...f, is_active: e.target.value, page: 1 }))}
                            className="h-9 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <option value="">Semua status</option>
                            <option value="1">Aktif</option>
                            <option value="0">Nonaktif</option>
                        </select>

                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Cari nama / domain / deskripsi..."
                            className="h-9 w-full px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                        />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                            value={filters.domain}
                            onChange={(e) => setFilters((f) => ({ ...f, domain: e.target.value, page: 1 }))}
                            disabled={domainsLoading}
                            className="h-9 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 disabled:opacity-50"
                        >
                            <option value="">{domainsLoading ? 'Memuat...' : 'Semua domain'}</option>
                            {domains.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>

                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Cari nama / domain / deskripsi..."
                            className="h-9 w-full px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                        />
                    </div>
                )}

                {/* Tabel */}
                <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Nama</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Domain</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Tipe</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Status</th>
                                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading && (
                                    <tr><td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-500">
                                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />Memuat...
                                    </td></tr>
                                )}
                                {!isLoading && rags.length === 0 && (
                                    <tr><td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">Belum ada RAG.</td></tr>
                                )}
                                {!isLoading && rags.map((r) => (
                                    <tr key={r.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="px-4 py-1.5 font-semibold text-slate-900 dark:text-slate-100">
                                            {r.name}
                                            {r.description && <p className="text-xs text-slate-500 mt-0.5">{r.description}</p>}
                                        </td>
                                        <td className="px-4 py-1.5 font-mono text-xs text-slate-600 dark:text-slate-400">{r.domain}</td>
                                        <td className="px-4 py-1.5">
                                            <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                                r.is_global
                                                    ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-900'
                                                    : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                                            }`}>
                                                {r.is_global ? 'Global' : `User: ${r.user_name}`}
                                            </span>
                                        </td>
                                        <td className="px-4 py-1.5">
                                            <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                                r.is_active === 1
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900'
                                                    : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700'
                                            }`}>
                                                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                                {r.is_active === 1 ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-1.5">
                                            <div className="flex justify-end">
                                                <button
                                                    onClick={(e) => {
                                                        const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                                                        setActionOpen(
                                                            actionOpen?.id === r.id
                                                                ? null
                                                                : { id: r.id, x: rect.right, y: rect.bottom + 4 }
                                                        );
                                                    }}
                                                    className="w-8 h-8 flex items-center justify-center rounded-md bg-slate-100 text-slate-600 cursor-pointer hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100 transition-colors"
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

            {/* Dropdown aksi — portal ke body */}
            {actionOpen && (() => {
                const rag = rags.find((r) => r.id === actionOpen.id);
                if (!rag) return null;
                const canEdit = rag.is_global || rag.user_id === currentUserId;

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
                                onClick={() => { setActionOpen(null); handleToggle(rag); }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                            >
                                {rag.is_active === 1 ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                {rag.is_active === 1 ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>

                            {canEdit && (
                                <Link
                                    href={`/admin/rags/${rag.id}/edit`}
                                    onClick={() => setActionOpen(null)}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                    <Pencil className="w-3.5 h-3.5" />
                                    Edit
                                </Link>
                            )}

                            <div className="my-1 h-px bg-slate-200 dark:bg-slate-800" />

                            <button
                                onClick={() => { setActionOpen(null); setDeleteTarget(rag); }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30 cursor-pointer"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Hapus
                            </button>
                        </div>
                    </>,
                    document.body
                );
            })()}

            {/* Confirm Dialog */}
            {deleteTarget && (
                <ConfirmDialog
                    title="Hapus RAG"
                    message={`Yakin hapus RAG "${deleteTarget.name}"? Tindakan ini tidak bisa dibatalkan.`}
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