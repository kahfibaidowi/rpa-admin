import { useRef, useState } from 'react';
import { AlertTriangle, Lock, Loader2 } from 'lucide-react';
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

export default function DeleteUserForm({ className = '', showToast }: Props) {
    const [confirming, setConfirming] = useState(false);
    const passwordInput = useRef<HTMLInputElement>(null);

    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    function closeModal() {
        setConfirming(false);
        setErrors({});
        setPassword('');
    }

    async function handleDelete(e: React.FormEvent) {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const { ok, status, data } = await apiFetch('/api/profile', {
            method: 'DELETE',
            body: JSON.stringify({ password }),
        });

        setProcessing(false);
        if (handleAuthError(status)) return;

        if (ok) {
            // Session sudah invalid → redirect ke login
            window.location.href = '/login';
        } else if (status === 422) {
            const mapped: Record<string, string> = {};
            Object.entries(data.errors || {}).forEach(([k, v]: any) => {
                mapped[k] = Array.isArray(v) ? v[0] : v;
            });
            setErrors(mapped);
            passwordInput.current?.focus();
            const firstError = Object.values(mapped)[0];
            showToast?.('error', firstError || 'Password salah.');
        } else {
            showToast?.('error', data?.message || 'Gagal menghapus akun.');
        }
    }

    return (
        <section className={className}>
            <header>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Hapus Akun
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Setelah akun dihapus, semua data akan hilang permanen. Sebelum menghapus,
                    harap unduh data yang ingin Anda simpan.
                </p>
            </header>

            <button
                onClick={() => setConfirming(true)}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-red-600 text-white text-sm font-semibold shadow-sm hover:bg-red-700 transition-colors"
            >
                <AlertTriangle className="w-4 h-4" />
                Hapus Akun
            </button>

            {confirming && (
                <div
                    className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) closeModal();
                    }}
                >
                    <form
                        onSubmit={handleDelete}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4"
                    >
                        <div>
                            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                Yakin ingin menghapus akun?
                            </h3>
                            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                                Semua data akan hilang permanen. Masukkan password untuk konfirmasi.
                            </p>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                Password
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    ref={passwordInput}
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Password"
                                    autoFocus
                                    className={INPUT_CLASS}
                                />
                            </div>
                            {errors.password && (
                                <p className="text-xs text-red-500 mt-1">{errors.password}</p>
                            )}
                        </div>

                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={closeModal}
                                className="px-3 py-1.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
                            >
                                {processing ? (
                                    <>
                                        <Loader2 className="w-3 h-3 animate-spin" /> Menghapus...
                                    </>
                                ) : (
                                    'Hapus Akun'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </section>
    );
}