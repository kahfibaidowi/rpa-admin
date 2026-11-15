import { Head, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Mail, Lock, Loader2 } from 'lucide-react';

const INPUT_CLASS = `
  w-full px-3 py-2 pl-9
  bg-white border border-slate-200 rounded-md
  text-sm text-slate-700 placeholder-slate-400
  outline-none
  focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20
  dark:bg-slate-950 dark:border-slate-800 dark:text-slate-200 dark:placeholder-slate-500
`;

interface ResetProps {
    token: string;
    email: string;
}

export default function ResetPassword({ token, email }: ResetProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token: token,
        email: email,
        password: '',
        password_confirmation: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/reset-password', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Reset Password" />

            <div className="mb-5">
                <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Reset Password
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    Masukkan password baru Anda.
                </p>
            </div>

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
                            className={INPUT_CLASS}
                        />
                    </div>
                    {errors.email && (
                        <p className="text-xs text-red-500 mt-1">{errors.email}</p>
                    )}
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Password Baru
                    </label>
                    <div className="relative">
                        <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            autoComplete="new-password"
                            autoFocus
                            className={INPUT_CLASS}
                            placeholder="••••••••"
                        />
                    </div>
                    {errors.password && (
                        <p className="text-xs text-red-500 mt-1">{errors.password}</p>
                    )}
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Konfirmasi Password
                    </label>
                    <div className="relative">
                        <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="password"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            autoComplete="new-password"
                            className={INPUT_CLASS}
                            placeholder="••••••••"
                        />
                    </div>
                    {errors.password_confirmation && (
                        <p className="text-xs text-red-500 mt-1">{errors.password_confirmation}</p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                    {processing ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...
                        </>
                    ) : (
                        'Reset Password'
                    )}
                </button>
            </form>
        </GuestLayout>
    );
}