import { Head, Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { AdminLayout } from '../../../Layouts/AdminLayout';
import { Toast, ToastType } from '../../../Components/Admin/Toast';
import { apiFetch, handleAuthError } from '../../../lib/api';
import { Loader2 } from 'lucide-react';
import { usePage } from '@inertiajs/react';

const INPUT_CLASS = `
  w-full px-3 py-2 bg-white border border-slate-200 rounded-md
  text-sm text-slate-700 outline-none
  focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20
  disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-50
  dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 dark:disabled:bg-slate-950
`;

function Req() {
    return <span className="text-red-500 ml-0.5">*</span>;
}

export default function RagForm({ ragId }: { ragId: number | null }) {
    const { auth } = usePage().props as any;
    const isAdmin = auth?.user?.is_admin === true;

    const isEdit = ragId !== null;

    const [form, setForm] = useState({ name: '', domain: '', prompt: '', description: '' });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);
    const [isLoading, setIsLoading] = useState(isEdit);
    const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(null);

    useEffect(() => {
        if (!isEdit) return;
        (async () => {
            setIsLoading(true);
            const { ok, status, data } = await apiFetch<{ rag: any }>(`/api/rags/${ragId}`);
            if (handleAuthError(status)) return;
            if (ok && data.rag) {
                setForm({
                    name: data.rag.name,
                    domain: data.rag.domain,
                    prompt: data.rag.prompt,
                    description: data.rag.description || '',
                });
            } else {
                setToast({ type: 'error', message: (data as any)?.message || 'Gagal memuat RAG.' });
            }
            setIsLoading(false);
        })();
    }, [isEdit, ragId]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const url = isEdit ? `/api/rags/${ragId}` : '/api/rags';
        const method = isEdit ? 'PUT' : 'POST';
        const body = isEdit
            ? { prompt: form.prompt, description: form.description }
            : form;

        const { ok, status, data } = await apiFetch(url, {
            method,
            body: JSON.stringify(body),
        });

        setProcessing(false);
        if (handleAuthError(status)) return;

        if (ok) {
            setToast({ type: 'success', message: (data as any).message });
            if (!isEdit) setForm({ name: '', domain: '', prompt: '', description: '' });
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
                <Head title="Edit RAG" />
                <div className="max-w-2xl">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 flex items-center justify-center">
                        <Loader2 className="w-5 h-5 animate-spin text-violet-600" />
                        <span className="ml-2 text-sm text-slate-500">Memuat...</span>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    const pageTitle = isEdit ? 'Edit RAG' : isAdmin ? 'Buat Template' : 'Tambah RAG';
    const pageSubtitle = isEdit
        ? 'Perbarui prompt RAG'
        : isAdmin
            ? 'Template global yang bisa dipakai semua user'
            : 'Buat template RAG pribadi';

    return (
        <AdminLayout>
            <Head title={pageTitle} />
            <div className="max-w-2xl space-y-4">
                <div className="flex items-center gap-3">
                    <Link href="/admin/rags" className="w-8 h-8 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">←</Link>
                    <div>
                        <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">{pageTitle}</h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">{pageSubtitle}</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Nama RAG<Req /></label>
                            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={isEdit || processing} className={INPUT_CLASS} />
                            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
                            {isEdit && <p className="text-xs text-slate-500 mt-1">Nama tidak bisa diubah saat edit.</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Domain<Req /></label>
                            <input type="text" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} disabled={isEdit || processing} placeholder="example.com" className={INPUT_CLASS} />
                            {errors.domain && <p className="text-xs text-red-500 mt-1">{errors.domain}</p>}
                            {isEdit && <p className="text-xs text-slate-500 mt-1">Domain tidak bisa diubah saat edit.</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Deskripsi</label>
                            <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} disabled={processing} className={INPUT_CLASS} />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Prompt<Req /></label>
                            <textarea value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} disabled={processing} rows={8} className={`${INPUT_CLASS} resize-vertical font-mono text-xs`} />
                            {errors.prompt && <p className="text-xs text-red-500 mt-1">{errors.prompt}</p>}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button type="submit" disabled={processing} className="px-4 py-2 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold shadow-sm hover:shadow-md disabled:opacity-50 transition-all">
                            {processing ? 'Menyimpan...' : isEdit ? 'Update RAG' : isAdmin ? 'Simpan Template' : 'Simpan RAG'}
                        </button>
                        <Link href="/admin/rags" className="px-4 py-2 rounded-md bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">Batal</Link>
                    </div>
                </form>
            </div>
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
        </AdminLayout>
    );
}