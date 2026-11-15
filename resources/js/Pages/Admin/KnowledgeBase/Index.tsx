import { Head, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AdminLayout } from '../../../Layouts/AdminLayout';
import { ConfirmDialog } from '../../../Components/Admin/ConfirmDialog';
import { Toast, ToastType } from '../../../Components/Admin/Toast';
import { Pagination } from '../../../Components/Admin/Pagination';
import { apiFetch, handleAuthError } from '../../../lib/api';
import { Trash2, Eye, Loader2, X, MoreVertical } from 'lucide-react';

interface KbItem {
    id: number;
    user_id: number | null;
    user_name: string | null;
    rag_id: number | null;
    rag_name: string | null;
    rag_domain: string | null;
    domain: string;
    goal: string;
    steps: any[];
    is_global: boolean;
    created_at: string;
    updated_at: string;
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
    user: string;
}

const DEFAULT_FILTERS: Filters = {
    per_page: '10',
    page: 1,
    last_page: 1,
    total: 0,
    q: '',
    domain: '',
    user: '',
};

export default function KnowledgeBaseIndex() {
    const { auth } = usePage().props as any;
    const isAdmin = auth?.user?.is_admin === true;
    const currentUserId = auth?.user?.id;

    const [items, setItems] = useState<KbItem[]>([]);
    const [users, setUsers] = useState<Owner[]>([]);
    const [domains, setDomains] = useState<string[]>([]);
    const [domainsLoading, setDomainsLoading] = useState(false);
    const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
    const [searchInput, setSearchInput] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const [deleteTarget, setDeleteTarget] = useState<KbItem | null>(null);
    const [detailTarget, setDetailTarget] = useState<KbItem | null>(null);
    const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(null);

    // Dropdown aksi — posisi via portal (pola sama dengan menu RAG)
    const [actionOpen, setActionOpen] = useState<{ id: number; x: number; y: number } | null>(null);

    // Filter user (admin) — fetch dari /api/users
    useEffect(() => {
        if (!isAdmin) return;
        (async () => {
            const { ok, status, data } = await apiFetch<{ data: Owner[] }>(
                '/api/users?per_page=1000'
            );
            if (handleAuthError(status)) return;
            if (ok) setUsers(data.data || []);
        })();
    }, [isAdmin]);

    // Filter domain — fetch dari /api/rags/type/domains (relasi rag_id).
    // Bertingkat: jika user diubah, domain di-reset ke "" lalu domain di-fetch
    // ulang dengan parameter user. Role user: otomatis pakai user sendiri (backend).
    useEffect(() => {
        setFilters((f) => ({ ...f, domain: '', page: 1 }));
        setDomains([]);

        (async () => {
            setDomainsLoading(true);
            const params = new URLSearchParams();
            if (isAdmin && filters.user) params.set('user', filters.user);

            const { ok, status, data } = await apiFetch<{ domains: string[] }>(
                `/api/rags/type/domains?${params.toString()}`
            );
            if (handleAuthError(status)) return;
            if (ok) setDomains(data.domains || []);
            setDomainsLoading(false);
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters.user, isAdmin]);

    // Debounce search
    useEffect(() => {
        const t = setTimeout(() => {
            setFilters((f) => ({ ...f, q: searchInput, page: 1 }));
        }, 500);
        return () => clearTimeout(t);
    }, [searchInput]);

    const loadItems = useCallback(async () => {
        setIsLoading(true);
        const params = new URLSearchParams();
        params.set('per_page', filters.per_page);
        params.set('page', String(filters.page));
        if (filters.q) params.set('q', filters.q);
        if (filters.domain) params.set('domain', filters.domain);
        if (isAdmin && filters.user) params.set('user', filters.user);

        const { ok, status, data } = await apiFetch<{
            data: KbItem[];
            page: number;
            last_page: number;
            per_page: number;
            total: number;
        }>(`/api/knowledge_bases?${params.toString()}`);

        if (handleAuthError(status)) return;

        if (ok) {
            setItems(data.data || []);
            setFilters((f) => ({
                ...f,
                page: data.page,
                last_page: data.last_page,
                total: data.total,
                per_page: String(data.per_page),
            }));
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Gagal memuat KB.' });
        }
        setIsLoading(false);
    }, [filters.per_page, filters.page, filters.q, filters.domain, filters.user, isAdmin]);

    useEffect(() => { loadItems(); }, [loadItems]);

    async function handleDeleteConfirm() {
        if (!deleteTarget) return;
        const { ok, status, data } = await apiFetch(`/api/knowledge_bases/${deleteTarget.id}`, {
            method: 'DELETE',
        });
        if (handleAuthError(status)) return;
        setDeleteTarget(null);
        if (ok) {
            setToast({ type: 'success', message: data.message });
            loadItems();
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Gagal menghapus KB.' });
        }
    }

    const selectClass = "h-9 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200";
    const actionTriggerClass = "w-8 h-8 flex items-center justify-center rounded-md bg-slate-100 text-slate-600 cursor-pointer hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100 transition-colors";

    return (
        <AdminLayout>
            <Head title="Knowledge Base" />
            <div className="space-y-4">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        Knowledge Base
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {isAdmin
                            ? 'Riwayat langkah automation semua user, per domain + goal'
                            : 'Riwayat langkah automation Anda, per domain + goal'}
                    </p>
                </div>

                {/* Filter — admin: user, domain, q (bertingkat). User: domain, q */}
                {isAdmin ? (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <select
                            value={filters.user}
                            onChange={(e) => setFilters((f) => ({ ...f, user: e.target.value, page: 1 }))}
                            className={selectClass}
                        >
                            <option value="">Semua user</option>
                            <option value="global">System (Global)</option>
                            {users.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                        </select>

                        <select
                            value={filters.domain}
                            onChange={(e) => setFilters((f) => ({ ...f, domain: e.target.value, page: 1 }))}
                            disabled={domainsLoading}
                            className={`${selectClass} disabled:opacity-50`}
                        >
                            <option value="">{domainsLoading ? 'Memuat...' : 'Semua domain'}</option>
                            {domains.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>

                        <div className="sm:col-span-2">
                            <input
                                type="text"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Cari domain / goal..."
                                className={`${selectClass} w-full`}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                            value={filters.domain}
                            onChange={(e) => setFilters((f) => ({ ...f, domain: e.target.value, page: 1 }))}
                            disabled={domainsLoading}
                            className={`${selectClass} disabled:opacity-50`}
                        >
                            <option value="">{domainsLoading ? 'Memuat...' : 'Semua domain'}</option>
                            {domains.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>

                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Cari domain / goal..."
                            className={`${selectClass} w-full`}
                        />
                    </div>
                )}

                {/* Table */}
                <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Domain</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Goal</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">RAG</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Owner</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Langkah</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Diperbarui</th>
                                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading && (
                                    <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">
                                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />Memuat...
                                    </td></tr>
                                )}
                                {!isLoading && items.length === 0 && (
                                    <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">Belum ada KB.</td></tr>
                                )}
                                {!isLoading && items.map((kb) => (
                                    <tr key={kb.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="px-4 py-1.5 font-mono text-xs text-slate-700 dark:text-slate-300">{kb.domain}</td>
                                        <td className="px-4 py-1.5 text-slate-700 dark:text-slate-300 max-w-xs truncate">{kb.goal}</td>
                                        <td className="px-4 py-1.5">
                                            {kb.rag_name ? (
                                                <span className="text-xs text-slate-600 dark:text-slate-400">{kb.rag_name}</span>
                                            ) : (
                                                <span className="text-xs text-slate-400 dark:text-slate-600">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-1.5">
                                            <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                                kb.is_global
                                                    ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-900'
                                                    : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                                            }`}>
                                                {kb.is_global ? 'System' : kb.user_name}
                                            </span>
                                        </td>
                                        <td className="px-4 py-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
                                            {Array.isArray(kb.steps) ? `${kb.steps.length} langkah` : '—'}
                                        </td>
                                        <td className="px-4 py-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
                                            {new Date(kb.updated_at).toLocaleString('id-ID', {
                                                day: '2-digit', month: 'short', year: 'numeric',
                                                hour: '2-digit', minute: '2-digit',
                                            })}
                                        </td>
                                        <td className="px-4 py-1.5">
                                            <div className="flex justify-end">
                                                <button
                                                    onClick={(e) => {
                                                        const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                                                        setActionOpen(
                                                            actionOpen?.id === kb.id
                                                                ? null
                                                                : { id: kb.id, x: rect.right, y: rect.bottom + 4 }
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
                const kb = items.find((k) => k.id === actionOpen.id);
                if (!kb) return null;
                const canDelete = isAdmin || kb.user_id === currentUserId;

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
                                onClick={() => { setActionOpen(null); setDetailTarget(kb); }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                            >
                                <Eye className="w-3.5 h-3.5" />
                                Lihat Detail
                            </button>

                            {canDelete && (
                                <>
                                    <div className="my-1 h-px bg-slate-200 dark:bg-slate-800" />
                                    <button
                                        onClick={() => { setActionOpen(null); setDeleteTarget(kb); }}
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
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
                        <div className="flex items-start justify-between p-4 border-b border-slate-200 dark:border-slate-800">
                            <div className="min-w-0">
                                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                    {detailTarget.domain}
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">{detailTarget.goal}</p>
                            </div>
                            <button
                                onClick={() => setDetailTarget(null)}
                                className="w-8 h-8 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-4 overflow-y-auto">
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                Langkah ({Array.isArray(detailTarget.steps) ? detailTarget.steps.length : 0}):
                            </p>
                            <div className="space-y-1">
                                {Array.isArray(detailTarget.steps) && detailTarget.steps.map((s: any, i: number) => (
                                    <div key={i} className="text-xs bg-slate-50 dark:bg-slate-950 rounded px-2 py-1.5 font-mono">
                                        <span className="text-slate-400 mr-2">{i + 1}.</span>
                                        <span className="text-slate-700 dark:text-slate-300">
                                            {typeof s === 'string' ? s : JSON.stringify(s)}
                                        </span>
                                    </div>
                                ))}
                                {(!Array.isArray(detailTarget.steps) || detailTarget.steps.length === 0) && (
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Tidak ada langkah.</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirm */}
            {deleteTarget && (
                <ConfirmDialog
                    title="Hapus Knowledge Base"
                    message={`Yakin hapus KB "${deleteTarget.domain} / ${deleteTarget.goal}"? Tindakan ini tidak bisa dibatalkan.`}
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
