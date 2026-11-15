import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { User, Mail, Loader2 } from 'lucide-react';
import { apiFetch, handleAuthError } from '../../../lib/api';
import { ToastType } from '../../../Components/Admin/Toast';

const INPUT_CLASS = `
  w-full px-3 py-2 pl-9
  bg-white border border-slate-200 rounded-md
  text-sm text-slate-700 placeholder-slate-400
  outline-none
  focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20
  dark:bg-slate-950 dark:border-slate-800 dark:text-slate-200 dark:placeholder-slate-500
`;

interface Props {
    mustVerifyEmail: boolean;
    status?: string;
    className?: string;
    showToast?: (type: ToastType, message: string) => void;
}

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
    showToast,
}: Props) {
    const { auth } = usePage().props as any;
    const user = auth.user;

    const [form, setForm] = useState({
        name: user.name,
        email: user.email,
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    function setField(key: 'name' | 'email', value: string) {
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

        const { ok, status: httpStatus, data } = await apiFetch('/api/profile', {
            method: 'PATCH',
            body: JSON.stringify(form),
        });

        setProcessing(false);
        if (handleAuthError(httpStatus)) return;

        if (ok) {
            showToast?.('success', data.message || 'Profil berhasil diperbarui.');
        } else if (httpStatus === 422) {
            const mapped: Record<string, string> = {};
            Object.entries(data.errors || {}).forEach(([k, v]: any) => {
                mapped[k] = Array.isArray(v) ? v[0] : v;
            });
            setErrors(mapped);
            const firstError = Object.values(mapped)[0];
            showToast?.('error', firstError || 'Periksa kembali input Anda.');
        } else {
            showToast?.('error', data?.message || 'Terjadi kesalahan.');
        }
    }

    return (
        <section className={className}>
            <header>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Informasi Profil
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Perbarui nama dan alamat email akun Anda.
                </p>
            </header>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Nama
                    </label>
                    <div className="relative">
                        <User className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            value={form.name}
                            onChange={(e) => setField('name', e.target.value)}
                            required
                            autoComplete="name"
                            className={INPUT_CLASS}
                        />
                    </div>
                    {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Email
                    </label>
                    <div className="relative">
                        <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="email"
                            value={form.email}
                            onChange={(e) => setField('email', e.target.value)}
                            required
                            autoComplete="username"
                            className={INPUT_CLASS}
                        />
                    </div>
                    {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                </div>

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div>
                        <p className="text-sm text-slate-800 dark:text-slate-300">
                            Email Anda belum terverifikasi.
                        </p>
                        {status === 'verification-link-sent' && (
                            <div className="mt-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                                Link verifikasi baru telah dikirim ke email Anda.
                            </div>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-4">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                        {processing ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...
                            </>
                        ) : (
                            'Simpan'
                        )}
                    </button>
                </div>
            </form>
        </section>
    );
}