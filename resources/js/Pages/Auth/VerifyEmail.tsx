import { Head, Link, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Mail, Loader2 } from 'lucide-react';

export default function VerifyEmail({ status }: { status?: string }) {
    const { post, processing } = useForm({});

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/email/verification-notification');
    };

    return (
        <GuestLayout>
            <Head title="Verifikasi Email" />

            <div className="mb-5">
                <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Verifikasi Email
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    Kami telah mengirim link verifikasi ke email Anda. Silakan cek inbox.
                </p>
            </div>

            {status === 'verification-link-sent' && (
                <div className="mb-4 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                    Link verifikasi baru telah dikirim ke email Anda.
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <button
                    type="submit"
                    disabled={processing}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                    {processing ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Mengirim...
                        </>
                    ) : (
                        <>
                            <Mail className="w-4 h-4" /> Kirim Ulang Verifikasi
                        </>
                    )}
                </button>

                <Link
                    href="/logout"
                    method="post"
                    as="button"
                    className="w-full inline-flex items-center justify-center px-4 py-2 rounded-md bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                >
                    Keluar
                </Link>
            </form>
        </GuestLayout>
    );
}