import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Checkbox } from '@/Components/Admin/Checkbox';
import { Mail, Lock, Loader2 } from 'lucide-react';

const INPUT_CLASS = `
  w-full px-3 py-2 pl-9
  bg-white border border-slate-200 rounded-md
  text-sm text-slate-700 placeholder-slate-400
  outline-none
  focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20
  dark:bg-slate-950 dark:border-slate-800 dark:text-slate-200 dark:placeholder-slate-500
`;

function GoogleIcon({ className = 'w-4 h-4' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
            <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
            <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
            <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
            <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
        </svg>
    );
}

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

export default function Login({ status, canResetPassword }: LoginProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const popupRef = useRef<Window | null>(null);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login', { onFinish: () => reset('password') });
    };

    /**
     * Login Google via popup. Fallback redirect penuh jika popup diblokir.
     */
    function handleGoogleLogin() {
        const w = 500;
        const h = 600;
        const left = window.screenX + (window.outerWidth - w) / 2;
        const top = window.screenY + (window.outerHeight - h) / 2;

        const popup = window.open(
            '/auth/google/redirect?popup=1',
            'google-login',
            `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
        );

        // Popup diblokir → fallback redirect penuh
        if (!popup) {
            window.location.href = '/auth/google/redirect';
            return;
        }

        popupRef.current = popup;
    }

    /**
     * Listener postMessage dari popup callback.
     */
    useEffect(() => {
        function handler(event: MessageEvent) {
            if (event.origin !== window.location.origin) return;

            if (event.data?.type === 'google-login-success') {
                window.location.href = '/admin';
            } else if (event.data?.type === 'google-login-error') {
                // Tampilkan error — bisa via alert, atau reload halaman login
                window.location.href = '/login';
            }
        }

        window.addEventListener('message', handler);
        return () => window.removeEventListener('message', handler);
    }, []);

    return (
        <GuestLayout>
            <Head title="Log in" />

            <div className="mb-5">
                <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">Masuk</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    Silakan masuk untuk melanjutkan
                </p>
            </div>

            {status && (
                <div className="mb-4 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Email
                    </label>
                    <div className="relative">
                        <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            autoComplete="username"
                            autoFocus
                            className={INPUT_CLASS}
                            placeholder="admin@example.com"
                        />
                    </div>
                    {errors.email && (
                        <p className="text-xs text-red-500 mt-1">{errors.email}</p>
                    )}
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Password
                    </label>
                    <div className="relative">
                        <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            autoComplete="current-password"
                            className={INPUT_CLASS}
                            placeholder="••••••••"
                        />
                    </div>
                    {errors.password && (
                        <p className="text-xs text-red-500 mt-1">{errors.password}</p>
                    )}
                </div>

                <div className="flex items-center justify-between">
                    <Checkbox
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                        label="Ingat saya"
                    />

                    {canResetPassword && (
                        <Link
                            href="/forgot-password"
                            className="text-xs text-violet-600 hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300 font-medium"
                        >
                            Lupa password?
                        </Link>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                    {processing ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Masuk...
                        </>
                    ) : (
                        'Masuk'
                    )}
                </button>
            </form>

            <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>
                <div className="relative flex justify-center">
                    <span className="bg-white px-3 text-xs text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                        atau
                    </span>
                </div>
            </div>

            <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
            >
                <GoogleIcon className="w-4 h-4" />
                Login dengan Google
            </button>
        </GuestLayout>
    );
}