import { useCallback, useEffect, useState } from 'react';
import { Key, Copy, Eye, EyeOff, Loader2, Trash2, Plus } from 'lucide-react';
import { apiFetch, handleAuthError } from '../../../lib/api';
import { ConfirmDialog } from '../../../Components/Admin/ConfirmDialog';
import { ToastType } from '../../../Components/Admin/Toast';

interface Props {
    showToast?: (type: ToastType, message: string) => void;
}

interface ExtensionKeyItem {
    id: number;
    name: string;
    key_prefix: string;
    last_used_at: string | null;
    created_at: string | null;
}

const INPUT_CLASS = `
    h-9 w-full px-3 rounded-md border border-slate-200 bg-white
    text-sm text-slate-700 placeholder-slate-400 outline-none
    focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20
    dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:placeholder-slate-500
`;

export default function ExtensionKeyManager({ showToast }: Props) {
    const [keys, setKeys] = useState<ExtensionKeyItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [name, setName] = useState('');
    const [generating, setGenerating] = useState(false);
    const [generatedKey, setGeneratedKey] = useState<string | null>(null);
    const [showKey, setShowKey] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<ExtensionKeyItem | null>(null);

    const loadKeys = useCallback(async () => {
        setLoading(true);
        const { ok, status, data } = await apiFetch<{ data: ExtensionKeyItem[] }>('/api/extension-keys');
        setLoading(false);
        if (handleAuthError(status)) return;

        if (ok) {
            setKeys(data.data || []);
        } else {
            showToast?.('error', (data as any)?.message || 'Gagal memuat daftar key.');
        }
    }, [showToast]);

    useEffect(() => { loadKeys(); }, [loadKeys]);

    const generateKey = async () => {
        const trimmed = name.trim();
        if (trimmed === '') {
            showToast?.('warning', 'Isi nama key terlebih dahulu.');
            return;
        }

        setGenerating(true);
        const { ok, status, data } = await apiFetch<{ data: { api_key: string } }>('/api/extension-keys', {
            method: 'POST',
            body: JSON.stringify({ name: trimmed }),
        });
        setGenerating(false);
        if (handleAuthError(status)) return;

        if (ok) {
            setName('');
            setGeneratedKey(data.data.api_key);
            setShowKey(true);
            showToast?.('success', 'API Key berhasil dibuat!');
            loadKeys();
        } else {
            showToast?.('error', (data as any)?.message || 'Gagal generate key.');
        }
    };

    const copyToClipboard = async () => {
        if (!generatedKey) return;
        try {
            await navigator.clipboard.writeText(generatedKey);
            showToast?.('success', 'API Key disalin ke clipboard!');
        } catch {
            showToast?.('error', 'Gagal menyalin — salin manual dari kotak key.');
        }
    };

    const deleteKey = async () => {
        if (!deleteTarget) return;
        const { ok, status, data } = await apiFetch(`/api/extension-keys/${deleteTarget.id}`, {
            method: 'DELETE',
        });
        if (handleAuthError(status)) return;
        setDeleteTarget(null);

        if (ok) {
            showToast?.('success', data.message || 'Key berhasil dihapus.');
            loadKeys();
        } else {
            showToast?.('error', (data as any)?.message || 'Gagal menghapus key.');
        }
    };

    const formatDate = (value: string | null) =>
        value
            ? new Date(value).toLocaleString('id-ID', {
                  day: '2-digit', month: 'short', year: 'numeric',
                  hour: '2-digit', minute: '2-digit',
              })
            : 'Belum dipakai';

    return (
        <div className="space-y-4">
            <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-sm">
                    <Key className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Kunci Ekstensi Browser
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        API key menghubungkan ekstensi AI Automator dengan akun Anda. Key hanya ditampilkan
                        penuh <strong>sekali</strong> saat dibuat — simpan dengan aman.
                    </p>
                </div>
            </div>

            {/* Form buat key baru */}
            <div className="flex flex-col sm:flex-row gap-2">
                <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') generateKey(); }}
                    placeholder="Nama key, mis. Browser Kantor..."
                    maxLength={100}
                    className={INPUT_CLASS}
                />
                <button
                    onClick={generateKey}
                    disabled={generating || name.trim() === ''}
                    className="inline-flex items-center justify-center gap-2 h-9 px-4 shrink-0 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-medium shadow-sm hover:shadow-md disabled:opacity-50 transition-all cursor-pointer"
                >
                    {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    Generate Key
                </button>
            </div>

            {/* Key baru — plaintext sekali tampil */}
            {generatedKey && (
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800 space-y-3">
                    <p className="text-sm text-green-800 dark:text-green-300 font-bold flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500" />
                        API Key Berhasil Dibuat!
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                        Salin key ini dan paste di menu <strong>Akun</strong> pada pengaturan ekstensi.
                        Setelah panel ini ditutup, key <strong>tidak bisa dilihat lagi</strong>.
                    </p>
                    <div className="flex items-center gap-2 bg-white dark:bg-slate-950 p-2 rounded border border-slate-200 dark:border-slate-800">
                        <code className="font-mono text-xs break-all flex-1 text-slate-700 dark:text-slate-300">
                            {showKey ? generatedKey : '•'.repeat(44)}
                        </code>
                        <button
                            onClick={() => setShowKey(!showKey)}
                            className="p-1.5 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                            title={showKey ? 'Sembunyikan' : 'Lihat'}
                        >
                            {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                            onClick={copyToClipboard}
                            className="p-1.5 text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-900/30 rounded cursor-pointer"
                            title="Copy"
                        >
                            <Copy className="w-4 h-4" />
                        </button>
                    </div>
                    <button
                        onClick={() => setGeneratedKey(null)}
                        className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 underline cursor-pointer"
                    >
                        Saya sudah menyimpan key — tutup panel ini
                    </button>
                </div>
            )}

            {/* Tabel key */}
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Nama</th>
                                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Key</th>
                                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Dibuat</th>
                                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Terakhir Dipakai</th>
                                <th className="text-right px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && (
                                <tr>
                                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />Memuat...
                                    </td>
                                </tr>
                            )}
                            {!loading && keys.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                                        Belum ada key. Buat key pertama dengan form di atas.
                                    </td>
                                </tr>
                            )}
                            {!loading && keys.map((k) => (
                                <tr key={k.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 transition-colors">
                                    <td className="px-4 py-2 font-medium text-slate-800 dark:text-slate-200">{k.name}</td>
                                    <td className="px-4 py-2">
                                        <code className="font-mono text-xs text-slate-500 dark:text-slate-400">
                                            {k.key_prefix}••••••••••
                                        </code>
                                    </td>
                                    <td className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                                        {formatDate(k.created_at)}
                                    </td>
                                    <td className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                                        {formatDate(k.last_used_at)}
                                    </td>
                                    <td className="px-4 py-2">
                                        <div className="flex justify-end">
                                            <button
                                                onClick={() => setDeleteTarget(k)}
                                                className="w-8 h-8 flex items-center justify-center rounded-md bg-slate-100 text-red-500 cursor-pointer hover:bg-red-50 hover:text-red-700 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/40 transition-colors"
                                                title="Hapus key"
                                                aria-label={`Hapus key ${k.name}`}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Confirm hapus */}
            {deleteTarget && (
                <ConfirmDialog
                    title="Hapus API Key"
                    message={`Yakin hapus key "${deleteTarget.name}"? Ekstensi yang memakai key ini akan langsung kehilangan akses.`}
                    confirmText="Hapus"
                    confirmDanger
                    onConfirm={deleteKey}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}
        </div>
    );
}
