import { Head, Link } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AdminLayout } from '../../../Layouts/AdminLayout';
import { ConfirmDialog } from '../../../Components/Admin/ConfirmDialog';
import { Toast, ToastType } from '../../../Components/Admin/Toast';
import { Pagination } from '../../../Components/Admin/Pagination';
import { apiFetch, handleAuthError } from '../../../lib/api';
import { Pencil, Power, PowerOff, Trash2, Loader2, MoreVertical } from 'lucide-react';

interface UserItem {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'user';
    is_active: boolean;
    created_at: string;
}

interface Filters {
    per_page: string;
    page: number;
    last_page: number;
    total: number;
    q: string;
    role: string;
    is_active: string;
}

const DEFAULT_FILTERS: Filters = {
    per_page: '10',
    page: 1,
    last_page: 1,
    total: 0,
    q: '',
    role: '',
    is_active: '',
};

export default function UsersIndex() {
    const [users, setUsers] = useState<UserItem[]>([]);
    const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
    const [searchInput, setSearchInput] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const [toggleTarget, setToggleTarget] = useState<UserItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<UserItem | null>(null);
    const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(null);

    // Dropdown aksi — posisi via portal (pola sama dengan menu RAG)
    const [actionOpen, setActionOpen] = useState<{ id: number; x: number; y: number } | null>(null);

    // Debounce search
    useEffect(() => {
        const t = setTimeout(() => {
            setFilters((f) => ({ ...f, q: searchInput, page: 1 }));
        }, 500);
        return () => clearTimeout(t);
    }, [searchInput]);

    const loadUsers = useCallback(async () => {
        setIsLoading(true);
        const params = new URLSearchParams();
        params.set('per_page', filters.per_page);
        params.set('page', String(filters.page));
        if (filters.q) params.set('q', filters.q);
        if (filters.role) params.set('role', filters.role);
        if (filters.is_active) params.set('is_active', filters.is_active);

        const { ok, status, data } = await apiFetch<{
            data: UserItem[];
            page: number;
            last_page: number;
            per_page: number;
            total: number;
        }>(`/api/users?${params.toString()}`);

        if (handleAuthError(status)) return;

        if (ok) {
            setUsers(data.data || []);
            setFilters((f) => ({
                ...f,
                page: data.page,
                last_page: data.last_page,
                total: data.total,
                per_page: String(data.per_page),
            }));
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Gagal memuat users.' });
        }
        setIsLoading(false);
    }, [filters.per_page, filters.page, filters.q, filters.role, filters.is_active]);

    useEffect(() => { loadUsers(); }, [loadUsers]);

    async function handleToggleConfirm() {
        if (!toggleTarget) return;
        const { ok, status, data } = await apiFetch(`/api/users/${toggleTarget.id}/toggle`, {
            method: 'POST',
        });
        if (handleAuthError(status)) return;
        setToggleTarget(null);
        if (ok) {
            setToast({ type: 'success', message: data.message });
            loadUsers();
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Gagal mengubah status.' });
        }
    }

    async function handleDeleteConfirm() {
        if (!deleteTarget) return;
        const { ok, status, data } = await apiFetch(`/api/users/${deleteTarget.id}`, {
            method: 'DELETE',
        });
        if (handleAuthError(status)) return;
        setDeleteTarget(null);
        if (ok) {
            setToast({ type: 'success', message: data.message });
            loadUsers();
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Gagal menghapus user.' });
        }
    }

    return (
        <AdminLayout>
            <Head title="Users" />
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">Users</h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Kelola akun admin dan user
                        </p>
                    </div>
                    <Link
                        href="/admin/users/create"
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-medium shadow-sm hover:shadow-md transition-all"
                    >
                        + Tambah User
                    </Link>
                </div>

                {/* Filter grid 4 kolom */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <select
                        value={filters.role}
                        onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value, page: 1 }))}
                        className="h-9 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                    >
                        <option value="">Semua role</option>
                        <option value="admin">Admin</option>
                        <option value="user">User</option>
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

                    <div className="sm:col-span-2">
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Cari nama / email..."
                            className="h-9 w-full px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                        />
                    </div>
                </div>

                {/* Table */}
                <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Nama</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Email</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Role</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Status</th>
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Dibuat</th>
                                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading && (
                                    <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500">
                                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />Memuat...
                                    </td></tr>
                                )}
                                {!isLoading && users.length === 0 && (
                                    <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">Tidak ada user.</td></tr>
                                )}
                                {!isLoading && users.map((u) => (
                                    <tr key={u.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="px-4 py-1.5 font-semibold text-slate-900 dark:text-slate-100">{u.name}</td>
                                        <td className="px-4 py-1.5 text-slate-600 dark:text-slate-400">{u.email}</td>
                                        <td className="px-4 py-1.5">
                                            <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${u.role === 'admin' ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-900' : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'}`}>
                                                {u.role === 'admin' ? 'Admin' : 'User'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-1.5">
                                            <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${u.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900' : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900'}`}>
                                                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                                {u.is_active ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
                                            {new Date(u.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </td>
                                        <td className="px-4 py-1.5">
                                            <div className="flex justify-end">
                                                <button
                                                    onClick={(e) => {
                                                        const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                                                        setActionOpen(
                                                            actionOpen?.id === u.id
                                                                ? null
                                                                : { id: u.id, x: rect.right, y: rect.bottom + 4 }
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

            {/* Dropdown aksi — portal ke body (pola sama dengan menu RAG) */}
            {actionOpen && (() => {
                const user = users.find((u) => u.id === actionOpen.id);
                if (!user) return null;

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
                            <Link
                                href={`/admin/users/${user.id}/edit`}
                                onClick={() => setActionOpen(null)}
                                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                            >
                                <Pencil className="w-3.5 h-3.5" />
                                Edit
                            </Link>

                            {user.role === 'user' ? (
                                <button
                                    onClick={() => { setActionOpen(null); setToggleTarget(user); }}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                    {user.is_active ? <PowerOff className="w-3.5 h-3.5" /> : <Power className="w-3.5 h-3.5" />}
                                    {user.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                </button>
                            ) : (
                                <button
                                    disabled
                                    title="Admin tidak bisa dinonaktifkan"
                                    className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-400 dark:text-slate-600 cursor-not-allowed"
                                >
                                    <PowerOff className="w-3.5 h-3.5" />
                                    Nonaktifkan
                                </button>
                            )}

                            <div className="my-1 h-px bg-slate-200 dark:bg-slate-800" />

                            <button
                                onClick={() => { setActionOpen(null); setDeleteTarget(user); }}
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

            {toggleTarget && (
                <ConfirmDialog
                    title={toggleTarget.is_active ? 'Nonaktifkan User' : 'Aktifkan User'}
                    message={toggleTarget.is_active ? `Yakin nonaktifkan user "${toggleTarget.name}"? User tidak akan bisa login.` : `Yakin aktifkan user "${toggleTarget.name}"?`}
                    confirmText={toggleTarget.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    confirmDanger={toggleTarget.is_active}
                    onConfirm={handleToggleConfirm}
                    onCancel={() => setToggleTarget(null)}
                />
            )}
            {deleteTarget && (
                <ConfirmDialog
                    title="Hapus User"
                    message={`Yakin hapus user "${deleteTarget.name}" (${deleteTarget.role})? Tindakan ini tidak bisa dibatalkan.`}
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