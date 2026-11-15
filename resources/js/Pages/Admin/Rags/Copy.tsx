import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { AdminLayout } from '../../../Layouts/AdminLayout';
import { Toast, ToastType } from '../../../Components/Admin/Toast';
import { apiFetch, handleAuthError } from '../../../lib/api';
import { Search, Loader2 } from 'lucide-react';

interface GlobalRag {
    id: number;
    name: string;
    domain: string;
    prompt: string;
    description: string | null;
}

export default function RagCopy() {
    const [domain, setDomain] = useState('');
    const [rags, setRags] = useState<GlobalRag[]>([]);
    const [selected, setSelected] = useState<number[]>([]);
    const [searching, setSearching] = useState(false);
    const [saving, setSaving] = useState(false);
    const [searched, setSearched] = useState(false);
    const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(null);

    async function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        if (!domain.trim()) return;
        setSearching(true);
        setSearched(true);
        setSelected([]);

        const { ok, status, data } = await apiFetch<{ rags: GlobalRag[] }>(
            `/api/admin/rags/global?domain=${encodeURIComponent(domain)}`
        );
        if (handleAuthError(status)) return;
        setRags(ok ? data.rags || [] : []);
        if (!ok) setToast({ type: 'error', message: (data as any)?.message || 'Gagal mencari RAG.' });
        setSearching(false);
    }

    function toggleSelect(id: number) {
        setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    }

    async function handleSave() {
        if (selected.length === 0) return;
        setSaving(true);

        const { ok, status, data } = await apiFetch('/api/rags/type/copy', {
            method: 'POST',
            body: JSON.stringify({ ragIds: selected }),
        });
        setSaving(false);
        if (handleAuthError(status)) return;

        if (ok) {
            setToast({ type: 'success', message: (data as any).message });
            setRags((prev) => prev.filter((r) => !selected.includes(r.id)));
            setSelected([]);
        } else {
            setToast({ type: 'error', message: (data as any)?.message || 'Gagal menyalin RAG.' });
        }
    }

    return (
        <AdminLayout>
            <Head title="Copy RAG dari Template" />
            <div className="max-w-3xl space-y-4">
                <div className="flex items-center gap-3">
                    <Link href="/admin/rags" className="w-8 h-8 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">←</Link>
                    <div>
                        <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">Copy RAG dari Template</h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Pilih domain, lalu pilih RAG global yang ingin di-copy.</p>
                    </div>
                </div>

                <form onSubmit={handleSearch} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex gap-2">
                    <input
                        type="text"
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                        placeholder="example.com"
                        className="h-9 flex-1 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                    />
                    <button type="submit" disabled={searching || !domain.trim()} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 disabled:opacity-50">
                        {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                        Cari
                    </button>
                </form>

                {searched && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                        {rags.length === 0 ? (
                            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                                Tidak ada RAG global untuk domain ini.
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {rags.map((r) => (
                                    <label key={r.id} className="flex items-start gap-3 p-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={selected.includes(r.id)}
                                            onChange={() => toggleSelect(r.id)}
                                            className="mt-1 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{r.name}</p>
                                            {r.description && <p className="text-xs text-slate-500 dark:text-slate-400">{r.description}</p>}
                                            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono mt-1 line-clamp-2">{r.prompt}</p>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleSave}
                        disabled={saving || selected.length === 0}
                        className="px-4 py-2 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                        {saving ? 'Menyimpan...' : `Simpan (${selected.length} dipilih)`}
                    </button>
                    <Link href="/admin/rags" className="px-4 py-2 rounded-md bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">Batal</Link>
                </div>
            </div>
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
        </AdminLayout>
    );
}