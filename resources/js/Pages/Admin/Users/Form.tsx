import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { AdminLayout } from '../../../Layouts/AdminLayout';
import { Toast, ToastType } from '../../../Components/Admin/Toast';
import { apiFetch, handleAuthError } from '../../../lib/api';
import { Loader2 } from 'lucide-react';

interface UserData {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'user';
    is_active: boolean;
}

interface FormData {
    role: 'admin' | 'user';
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
}

const INPUT_CLASS = `
  w-full px-3 py-2
  bg-white border border-slate-200 rounded-md
  text-sm text-slate-700 placeholder-slate-400
  outline-none
  focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20
  disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-50
  dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200
  dark:disabled:bg-slate-950
`;

function RequiredStar() {
    return <span className="text-red-500 ml-0.5">*</span>;
}

const EMPTY_FORM: FormData = {
    role: 'user',
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
};

export default function UserForm({ userId }: { userId: number | null }) {
    const { auth } = usePage().props as any;
    const currentUserId = auth?.user?.id;

    const isEdit = userId !== null;

    const [form, setForm] = useState<FormData>(EMPTY_FORM);
    const [initialForm, setInitialForm] = useState<FormData>(EMPTY_FORM);
    const [userData, setUserData] = useState<UserData | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);
    const [isLoading, setIsLoading] = useState(isEdit);
    const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(null);

    // Fetch detail saat edit
    useEffect(() => {
        if (!isEdit) return;

        (async () => {
            setIsLoading(true);
            const { ok, status, data } = await apiFetch<{ user: UserData }>(
                `/api/users/${userId}`
            );
            if (handleAuthError(status)) return;

            if (ok && data.user) {
                const u = data.user;
                setUserData(u);
                const next: FormData = {
                    role: u.role,
                    name: u.name,
                    email: u.email,
                    password: '',
                    password_confirmation: '',
                };
                setForm(next);
                setInitialForm(next);
            } else {
                setToast({ type: 'error', message: (data as any)?.message || 'Gagal memuat data user.' });
            }
            setIsLoading(false);
        })();
    }, [isEdit, userId]);

    function setField<K extends keyof FormData>(key: K, value: FormData[K]) {
        setForm((f) => ({ ...f, [key]: value }));
        if (errors[key]) {
            setErrors((e) => {
                const next = { ...e };
                delete next[key];
                return next;
            });
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const url = isEdit ? `/api/users/${userId}` : '/api/users';
        const method = isEdit ? 'PUT' : 'POST';

        const { ok, status, data } = await apiFetch(url, {
            method,
            body: JSON.stringify(form),
        });

        setProcessing(false);
        if (handleAuthError(status)) return;

        if (ok) {
            setToast({ type: 'success', message: (data as any).message });

            if (isEdit) {
                // Reset ke nilai awal + data terbaru
                const next: FormData = {
                    role: initialForm.role,
                    name: form.name,
                    email: form.email,
                    password: '',
                    password_confirmation: '',
                };
                setForm(next);
                setInitialForm(next);
            } else {
                setForm(EMPTY_FORM);
                setInitialForm(EMPTY_FORM);
            }
        } else if (status === 422) {
            const mapped: Record<string, string> = {};
            Object.entries((data as any).errors || {}).forEach(([k, v]: any) => {
                mapped[k] = Array.isArray(v) ? v[0] : v;
            });
            setErrors(mapped);
            setToast({ type: 'error', message: 'Periksa kembali input Anda.' });
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Terjadi kesalahan.' });
        }
    }

    if (isLoading) {
        return (
            <AdminLayout>
                <Head title="Edit User" />
                <div className="max-w-2xl">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 flex items-center justify-center">
                        <Loader2 className="w-5 h-5 animate-spin text-violet-600" />
                        <span className="ml-2 text-sm text-slate-500">Memuat data user...</span>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <Head title={isEdit ? 'Edit User' : 'Tambah User'} />

            <div className="max-w-2xl space-y-4">
                <div className="flex items-center gap-3">
                    <Link
                        href="/admin/users"
                        className="w-8 h-8 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                        ←
                    </Link>
                    <div>
                        <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {isEdit ? 'Edit User' : 'Tambah User'}
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {isEdit ? 'Perbarui data user' : 'Buat akun admin atau user baru'}
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">

                        {/* 1. Role */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                Role<RequiredStar />
                            </label>
                            {isEdit ? (
                                <>
                                    <input
                                        type="text"
                                        value={form.role === 'admin' ? 'Admin' : 'User'}
                                        disabled
                                        className={INPUT_CLASS}
                                    />
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        Role tidak bisa diubah setelah dibuat.
                                    </p>
                                </>
                            ) : (
                                <select
                                    value={form.role}
                                    onChange={(e) => setField('role', e.target.value as 'admin' | 'user')}
                                    disabled={processing}
                                    className={INPUT_CLASS}
                                >
                                    <option value="user">User</option>
                                    <option value="admin">Admin</option>
                                </select>
                            )}
                            {errors.role && <p className="text-xs text-red-500 mt-1">{errors.role}</p>}
                        </div>

                        {/* 2. Nama Lengkap */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                Nama Lengkap<RequiredStar />
                            </label>
                            <input
                                type="text"
                                value={form.name}
                                onChange={(e) => setField('name', e.target.value)}
                                disabled={processing}
                                autoFocus
                                className={INPUT_CLASS}
                            />
                            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
                        </div>

                        {/* 3. Email */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                Email<RequiredStar />
                            </label>
                            <input
                                type="email"
                                value={form.email}
                                onChange={(e) => setField('email', e.target.value)}
                                disabled={processing}
                                className={INPUT_CLASS}
                            />
                            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                        </div>

                        {/* 4. Password */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                Password{!isEdit && <RequiredStar />}
                            </label>
                            <input
                                type="password"
                                value={form.password}
                                onChange={(e) => setField('password', e.target.value)}
                                disabled={processing}
                                placeholder={isEdit ? 'Kosongkan jika tidak dirubah!' : ''}
                                className={INPUT_CLASS}
                            />
                            {isEdit && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    Kosongkan jika tidak dirubah!
                                </p>
                            )}
                            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
                        </div>

                        {/* 5. Konfirmasi Password */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                Konfirmasi Password{!isEdit && <RequiredStar />}
                            </label>
                            <input
                                type="password"
                                value={form.password_confirmation}
                                onChange={(e) => setField('password_confirmation', e.target.value)}
                                disabled={processing}
                                placeholder={isEdit ? 'Kosongkan jika tidak dirubah!' : ''}
                                className={INPUT_CLASS}
                            />
                            {errors.password_confirmation && (
                                <p className="text-xs text-red-500 mt-1">{errors.password_confirmation}</p>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-4 py-2 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            {processing ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin inline mr-1" /> Menyimpan...
                                </>
                            ) : isEdit ? (
                                'Update User'
                            ) : (
                                'Simpan User'
                            )}
                        </button>
                        <Link
                            href="/admin/users"
                            className="px-4 py-2 rounded-md bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                            Batal
                        </Link>
                    </div>
                </form>
            </div>

            {toast && (
                <Toast
                    type={toast.type}
                    message={toast.message}
                    onClose={() => setToast(null)}
                />
            )}
        </AdminLayout>
    );
}