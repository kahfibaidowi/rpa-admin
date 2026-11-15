import { useCallback, useEffect, useState } from 'react';
import { Send, RefreshCw, Loader2, ExternalLink, Unlink, CheckCircle2, XCircle } from 'lucide-react';
import { apiFetch, handleAuthError } from '../../../lib/api';
import { ConfirmDialog } from '../../../Components/Admin/ConfirmDialog';
import { ToastType } from '../../../Components/Admin/Toast';

interface Props {
    showToast?: (type: ToastType, message: string) => void;
}

interface LinkStatus {
    linked: boolean;
    username: string | null;
    linked_at: string | null;
}

export default function TelegramLinkForm({ showToast }: Props) {
    const [status, setStatus] = useState<LinkStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [deepLink, setDeepLink] = useState<string | null>(null);
    const [confirmUnlink, setConfirmUnlink] = useState(false);

    const loadStatus = useCallback(async (): Promise<LinkStatus | null> => {
        setLoading(true);
        const { ok, status: httpStatus, data } = await apiFetch<LinkStatus>('/api/telegram/link');
        setLoading(false);
        if (handleAuthError(httpStatus)) return null;

        if (ok) {
            setStatus(data);
            return data;
        }

        showToast?.('error', (data as any)?.message || 'Gagal memuat status Telegram.');
        return null;
    }, [showToast]);

    useEffect(() => { loadStatus(); }, [loadStatus]);

    async function handleGenerate() {
        setGenerating(true);
        const { ok, status: httpStatus, data } = await apiFetch<{ token: string; deep_link: string }>(
            '/api/telegram/link-token',
            { method: 'POST' }
        );
        setGenerating(false);
        if (handleAuthError(httpStatus)) return;

        if (ok) {
            setDeepLink(data.deep_link);
        } else {
            showToast?.('error', (data as any)?.message || 'Gagal membuat link Telegram.');
        }
    }

    async function handleUnlink() {
        const { ok, status: httpStatus, data } = await apiFetch('/api/telegram/link', {
            method: 'DELETE',
        });
        if (handleAuthError(httpStatus)) return;
        setConfirmUnlink(false);

        if (ok) {
            showToast?.('success', data.message || 'Berhasil memutus koneksi Telegram.');
            setDeepLink(null);
            loadStatus();
        } else {
            showToast?.('error', (data as any)?.message || 'Gagal memutus koneksi Telegram.');
        }
    }

    const primaryBtnClass = "inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-medium shadow-sm hover:shadow-md transition-all cursor-pointer disabled:opacity-50";
    const dangerBtnClass = "inline-flex items-center gap-1.5 h-9 px-4 rounded-md border border-red-200 bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/60 transition-colors cursor-pointer";
    const secondaryBtnClass = "inline-flex items-center gap-1.5 h-9 px-4 rounded-md border border-slate-200 bg-white text-slate-600 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer";

    return (
        <div className="space-y-4">
            <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm">
                    <Send className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Koneksi Telegram
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Hubungkan akun Telegram untuk menjalankan automation dari bot: pilih domain, pilih RAG, jalankan.
                    </p>
                </div>
            </div>

            {loading ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Memuat status...
                </p>
            ) : status?.linked ? (
                <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span>
                            Terhubung sebagai{' '}
                            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                                {status.username ? `@${status.username}` : '(tanpa username)'}
                            </span>
                        </span>
                    </div>
                    {status.linked_at && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Terhubung sejak:{' '}
                            {new Date(status.linked_at).toLocaleString('id-ID', {
                                day: '2-digit', month: 'short', year: 'numeric',
                                hour: '2-digit', minute: '2-digit',
                            })}
                        </p>
                    )}
                    <button onClick={() => setConfirmUnlink(true)} className={dangerBtnClass}>
                        <Unlink className="w-4 h-4" />
                        Putuskan Koneksi
                    </button>
                </div>
            ) : (
                <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                        <XCircle className="w-4 h-4 text-slate-400" />
                        Belum terhubung.
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button onClick={handleGenerate} disabled={generating} className={primaryBtnClass}>
                            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            Hubungkan Telegram
                        </button>
                        <button onClick={loadStatus} className={secondaryBtnClass}>
                            <RefreshCw className="w-4 h-4" />
                            Refresh Status
                        </button>
                    </div>
                </div>
            )}

            {/* Modal deep link */}
            {deepLink && (
                <div
                    className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={(e) => { if (e.target === e.currentTarget) setDeepLink(null); }}
                >
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md p-5 space-y-4">
                        <div>
                            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                Hubungkan Telegram
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                Klik tombol di bawah untuk membuka bot Telegram, lalu kirim perintah{' '}
                                <span className="font-mono font-semibold">/start</span> otomatis. Link berlaku 15 menit.
                            </p>
                        </div>

                        <div className="rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2">
                            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono break-all">
                                {deepLink}
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <a
                                href={deepLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-gradient-to-r from-sky-500 to-blue-600 text-white text-sm font-medium shadow-sm hover:shadow-md transition-all"
                            >
                                <ExternalLink className="w-4 h-4" />
                                Buka Telegram
                            </a>
                            <button
                                onClick={async () => {
                                    const s = await loadStatus();
                                    if (s?.linked) {
                                        setDeepLink(null);
                                        showToast?.('success', 'Telegram berhasil terhubung!');
                                    } else if (s) {
                                        showToast?.('warning', 'Belum terhubung. Kirim /start ke bot dulu, lalu Refresh lagi.');
                                    }
                                }}
                                className={secondaryBtnClass}
                            >
                                <RefreshCw className="w-4 h-4" />
                                Refresh
                            </button>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Sudah kirim /start di Telegram? Klik <strong>Refresh</strong> untuk cek status koneksi.
                        </p>
                    </div>
                </div>
            )}

            {/* Confirm unlink */}
            {confirmUnlink && (
                <ConfirmDialog
                    title="Putuskan Koneksi Telegram"
                    message="Yakin putuskan koneksi Telegram? Anda tidak akan bisa menjalankan automation dari bot sampai dihubungkan kembali."
                    confirmText="Putuskan"
                    confirmDanger
                    onConfirm={handleUnlink}
                    onCancel={() => setConfirmUnlink(false)}
                />
            )}
        </div>
    );
}
