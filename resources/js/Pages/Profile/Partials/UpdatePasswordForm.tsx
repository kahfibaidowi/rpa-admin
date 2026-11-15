import { usePage } from '@inertiajs/react';
import { useRef, useState } from 'react';
import { Lock, Loader2 } from 'lucide-react';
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
    className?: string;
    showToast?: (type: ToastType, message: string) => void;
}

export default function UpdatePasswordForm({ className = '', showToast }: Props) {
    const { auth } = usePage().props as any;
    const hasPassword = !!auth?.user?.has_password;

    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const [form, setForm] = useState({
        current_password: '',
        password: '',
        password_confirmation: '',
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    function setField(key: keyof typeof form, value: string) {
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

        const { ok, status, data } = await apiFetch('/api/password', {
            method: 'PUT',
            body: JSON.stringify(form),
        });

        setProcessing(false);
        if (handleAuthError(status)) return;

        if (ok) {
            setForm({
                current_password: '',
                password: '',
                password_confirmation: '',
            });
            showToast?.(
                'success',
                data.message || (hasPassword ? 'Password berhasil diubah.' : 'Password berhasil dibuat.')
            );
        } else if (status === 422) {
            const mapped: Record<string, string> = {};
            Object.entries(data.errors || {}).forEach(([k, v]: any) => {
                mapped[k] = Array.isArray(v) ? v[0] : v;
            });
            setErrors(mapped);

            if (mapped.password) {
                setForm((f) => ({ ...f, password: '', password_confirmation: '' }));
                passwordInput.current?.focus();
            }
            if (mapped.current_password) {
                setForm((f) => ({ ...f, current_password: '' }));
                currentPasswordInput.current?.focus();
            }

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
                    {hasPassword ? 'Ubah Password' : 'Buat Password'}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {hasPassword
                        ? 'Pastikan akun Anda menggunakan password yang panjang dan acak agar tetap aman.'
                        : 'Anda login dengan Google. Buat password untuk bisa login manual juga.'}
                </p>
            </header>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {hasPassword && (
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Password Saat Ini
                        </label>
                        <div className="relative">
                            <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                ref={currentPasswordInput}
                                type="password"
                                value={form.current_password}
                                onChange={(e) => setField('current_password', e.target.value)}
                                autoComplete="current-password"
                                className={INPUT_CLASS}
                            />
                        </div>
                        {errors.current_password && (
                            <p className="text-xs text-red-500 mt-1">{errors.current_password}</p>
                        )}
                    </div>
                )}

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Password Baru
                    </label>
                    <div className="relative">
                        <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            ref={passwordInput}
                            type="password"
                            value={form.password}
                            onChange={(e) => setField('password', e.target.value)}
                            autoComplete="new-password"
                            className={INPUT_CLASS}
                        />
                    </div>
                    {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Konfirmasi Password Baru
                    </label>
                    <div className="relative">
                        <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="password"
                            value={form.password_confirmation}
                            onChange={(e) => setField('password_confirmation', e.target.value)}
                            autoComplete="new-password"
                            className={INPUT_CLASS}
                        />
                    </div>
                    {errors.password_confirmation && (
                        <p className="text-xs text-red-500 mt-1">{errors.password_confirmation}</p>
                    )}
                </div>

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
                        ) : hasPassword ? (
                            'Ubah Password'
                        ) : (
                            'Buat Password'
                        )}
                    </button>
                </div>
            </form>
        </section>
    );
}