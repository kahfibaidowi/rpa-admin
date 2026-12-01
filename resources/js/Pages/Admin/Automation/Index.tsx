import { Head } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '../../../Layouts/AdminLayout';
import { Toast, ToastType } from '../../../Components/Admin/Toast';
import { apiFetch, handleAuthError } from '../../../lib/api';
import {
    Play, Loader2, CheckCircle2, XCircle, Clock, AlertCircle, X, ExternalLink,
    Bot, MonitorPlay,
} from 'lucide-react';

type AgentKey = 'hermes' | 'playwright';

const AGENT_TABS: { key: AgentKey; label: string; icon: any }[] = [
    { key: 'hermes', label: 'Hermes', icon: Bot },
    { key: 'playwright', label: 'Playwright', icon: MonitorPlay },
];

// Model yang tersedia untuk agent Playwright
const PLAYWRIGHT_MODELS = [
    'glm-5.3-flash',
    'gemini/gemini-3.1-flash-lite',
    'deepseek-v4-flash',
];

interface RagOption {
    id: number;
    name: string;
    domain: string;
    user_id: number | null;
    user_name: string | null;
    is_global: boolean;
}

interface UserOption {
    id: number;
    name: string;
}

interface Task {
    id: string;
    goal: string;
    url: string;
    selectedRag?: { name: string; prompt: string } | null;
    status: string;
    progress?: any;
    result?: any;
    error?: string;
    startedAt?: string;
    completedAt?: string;
    createdAt?: string;
}

interface AgentForm {
    ragId: string;
    personality: string;
    model: string;
}

const DEFAULT_FORM: AgentForm = { ragId: '', personality: 'profesional', model: 'glm-5.3-flash' };
const EMPTY_TASKS: Record<AgentKey, Task | null> = { hermes: null, playwright: null };

export default function AutomationIndex() {
    const [isAdmin, setIsAdmin] = useState(false);
    const [users, setUsers] = useState<UserOption[]>([]);
    const [domains, setDomains] = useState<string[]>([]);
    const [rags, setRags] = useState<RagOption[]>([]);
    const [isLoadingOptions, setIsLoadingOptions] = useState(true);

    // Tab agent aktif — tiap agent punya form & task sendiri (bisa jalan paralel)
    const [activeAgent, setActiveAgent] = useState<AgentKey>('hermes');
    const [formState, setFormState] = useState<Record<AgentKey, AgentForm>>({
        hermes: { ...DEFAULT_FORM, model: '' },
        playwright: { ...DEFAULT_FORM },
    });
    const [submitting, setSubmitting] = useState<Record<AgentKey, boolean>>({ hermes: false, playwright: false });
    const [taskState, setTaskState] = useState<Record<AgentKey, Task | null>>({ ...EMPTY_TASKS });

    // Filter bertingkat (dipakai bersama kedua tab)
    const [type, setType] = useState<'global' | 'user' | ''>('global');
    const [selectedUserId, setSelectedUserId] = useState<string>('');
    const [domain, setDomain] = useState<string>('');

    const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(null);

    const form = formState[activeAgent];
    const currentTask = taskState[activeAgent];
    const isRunning = (k: AgentKey) => {
        const t = taskState[k];
        return !!t && ['queued', 'running'].includes(t.status);
    };

    const setForm = (patch: Partial<AgentForm>) =>
        setFormState((s) => ({ ...s, [activeAgent]: { ...s[activeAgent], ...patch } }));

    const setAgentTask = (k: AgentKey, t: Task | null) =>
        setTaskState((s) => ({ ...s, [k]: t }));

    // Load options
    useEffect(() => {
        (async () => {
            setIsLoadingOptions(true);
            const { ok, status, data } = await apiFetch<{
                is_admin: boolean;
                users: UserOption[];
                domains: string[];
                rags: RagOption[];
            }>('/api/admin/automation/rag-options');
            if (handleAuthError(status)) return;

            if (ok) {
                setIsAdmin(data.is_admin);
                setUsers(data.users || []);
                setDomains(data.domains || []);
                setRags(data.rags || []);
            } else {
                setToast({ type: 'error', message: data?.message || 'Gagal memuat opsi RAG.' });
            }
            setIsLoadingOptions(false);
        })();
    }, []);

    // Opsi domain (filtered by type/user) — filter tipe hanya untuk admin;
    // role user selalu melihat seluruh RAG miliknya (sama dengan menu RAG).
    // CATATAN: JANGAN filter berdasarkan `domain` yang sedang dipilih di sini —
    // itu membuat opsi lain hilang saat satu domain sudah dipilih.
    const availableDomains = useMemo(() => {
        let filtered = rags;
        if (isAdmin) {
            if (type === 'global') filtered = filtered.filter((r) => r.is_global);
            else if (type === 'user') filtered = filtered.filter((r) => !r.is_global);
            if (type === 'user' && selectedUserId) {
                filtered = filtered.filter((r) => String(r.user_id) === selectedUserId);
            }
        }
        return Array.from(new Set(filtered.map((r) => r.domain))).sort();
    }, [rags, type, selectedUserId, isAdmin]);

    // Opsi RAG (filtered by type/user/domain)
    const availableRags = useMemo(() => {
        let filtered = rags;
        if (isAdmin) {
            if (type === 'global') filtered = filtered.filter((r) => r.is_global);
            else if (type === 'user') filtered = filtered.filter((r) => !r.is_global);
            if (type === 'user' && selectedUserId) {
                filtered = filtered.filter((r) => String(r.user_id) === selectedUserId);
            }
        }
        if (domain) filtered = filtered.filter((r) => r.domain === domain);
        return filtered;
    }, [rags, type, selectedUserId, domain, isAdmin]);

    // Reset domain/rag saat type/user berubah; reset rag saat domain berubah
    useEffect(() => {
        setDomain('');
        setFormState((s) => ({
            hermes: { ...s.hermes, ragId: '' },
            playwright: { ...s.playwright, ragId: '' },
        }));
    }, [type, selectedUserId]);
    useEffect(() => {
        setFormState((s) => ({
            hermes: { ...s.hermes, ragId: '' },
            playwright: { ...s.playwright, ragId: '' },
        }));
    }, [domain]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const agent = activeAgent;
        const f = formState[agent];
        if (!f.ragId) return;

        setSubmitting((s) => ({ ...s, [agent]: true }));
        const body: Record<string, any> = {
            ragId: parseInt(f.ragId, 10),
            personality: f.personality,
            agent,
        };
        if (agent === 'playwright') body.model = f.model;

        const { ok, status, data } = await apiFetch('/api/admin/automation/run', {
            method: 'POST',
            body: JSON.stringify(body),
        });
        setSubmitting((s) => ({ ...s, [agent]: false }));

        if (handleAuthError(status)) return;

        if (ok && data?.status === 'success') {
            setAgentTask(agent, data.task);
            setFormState((s) => ({ ...s, [agent]: { ...s[agent], ragId: '' } }));
            setToast({ type: 'success', message: `Task ${agent} dimulai.` });
        } else {
            setToast({ type: 'error', message: data?.error || 'Gagal menjalankan task.' });
        }
    }

    async function handleCancel(agent: AgentKey) {
        const t = taskState[agent];
        if (!t) return;
        const { ok, status, data } = await apiFetch('/api/admin/automation/cancel', {
            method: 'POST',
            body: JSON.stringify({ id: t.id }),
        });
        if (handleAuthError(status)) return;
        if (ok) setAgentTask(agent, { ...t, status: 'cancelled' });
        else setToast({ type: 'error', message: data?.error || 'Gagal membatalkan task.' });
    }

    const selectClass = "w-full px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-200 disabled:opacity-50";

    return (
        <AdminLayout>
            <Head title="Automation" />
            <div className="max-w-3xl space-y-5">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">Automation</h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Jalankan template RAG dengan agent pilihan — Hermes dan Playwright bisa berjalan bersamaan.
                    </p>
                </div>

                {/* Tab agent */}
                <div className="border-b border-slate-200 dark:border-slate-800">
                    <nav className="flex gap-1 -mb-px">
                        {AGENT_TABS.map((tab) => {
                            const Icon = tab.icon;
                            const active = activeAgent === tab.key;
                            const running = isRunning(tab.key);
                            return (
                                <button
                                    key={tab.key}
                                    onClick={() => setActiveAgent(tab.key)}
                                    className={`
                                        inline-flex items-center gap-2 px-4 py-2.5
                                        text-sm font-medium border-b-2 transition-colors cursor-pointer
                                        ${
                                            active
                                                ? 'border-violet-600 text-violet-600 dark:border-violet-400 dark:text-violet-400'
                                                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:border-slate-700'
                                        }
                                    `}
                                >
                                    <Icon className="w-4 h-4" />
                                    {tab.label}
                                    {running && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />}
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Form agent aktif */}
                <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                    {isLoadingOptions ? (
                        <div className="flex items-center justify-center py-6">
                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                            <span className="text-sm text-slate-500">Memuat opsi RAG...</span>
                        </div>
                    ) : (
                        <>
                            {/* Admin: type + user */}
                            {isAdmin && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                            Tipe RAG
                                        </label>
                                        <select
                                            value={type}
                                            onChange={(e) => setType(e.target.value as any)}
                                            className={selectClass}
                                        >
                                            <option value="global">Global</option>
                                            <option value="user">User</option>
                                        </select>
                                    </div>

                                    {type === 'user' && (
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                                User
                                            </label>
                                            <select
                                                value={selectedUserId}
                                                onChange={(e) => setSelectedUserId(e.target.value)}
                                                className={selectClass}
                                            >
                                                <option value="">-- Pilih User --</option>
                                                {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                                            </select>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Domain */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                    Domain
                                </label>
                                <select
                                    value={domain}
                                    onChange={(e) => setDomain(e.target.value)}
                                    disabled={availableDomains.length === 0}
                                    className={`${selectClass} disabled:opacity-50`}
                                >
                                    <option value="">-- Pilih Domain --</option>
                                    {availableDomains.map((d) => <option key={d} value={d}>{d}</option>)}
                                </select>
                                {availableDomains.length === 0 && (
                                    <p className="text-xs text-slate-500 mt-1">Tidak ada domain tersedia.</p>
                                )}
                            </div>

                            {/* RAG */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                    Template RAG *
                                </label>
                                <select
                                    value={form.ragId}
                                    onChange={(e) => setForm({ ragId: e.target.value })}
                                    required
                                    disabled={!domain || availableRags.length === 0}
                                    className={`${selectClass} disabled:opacity-50`}
                                >
                                    <option value="">-- Pilih Template RAG --</option>
                                    {availableRags.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.name} {r.is_global ? '(global)' : `(user: ${r.user_name})`}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Personality */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                    Personality
                                </label>
                                <select
                                    value={form.personality}
                                    onChange={(e) => setForm({ personality: e.target.value })}
                                    className={selectClass}
                                >
                                    <option value="profesional">Profesional</option>
                                    <option value="robot">Robot</option>
                                </select>
                            </div>

                            {/* Model — khusus Playwright */}
                            {activeAgent === 'playwright' && (
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                        Model
                                    </label>
                                    <select
                                        value={form.model}
                                        onChange={(e) => setForm({ model: e.target.value })}
                                        className={selectClass}
                                    >
                                        {PLAYWRIGHT_MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
                                    </select>
                                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                                        Butuh service Playwright aktif — kontrak: PLAYWRIGHT-AGENT.md
                                    </p>
                                </div>
                            )}

                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={submitting[activeAgent] || !form.ragId}
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold rounded-md shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                >
                                    {submitting[activeAgent] ? (
                                        <><Loader2 className="w-4 h-4 animate-spin" /> Mengirim...</>
                                    ) : (
                                        <><Play className="w-4 h-4" /> Jalankan {activeAgent === 'hermes' ? 'Hermes' : 'Playwright'}</>
                                    )}
                                </button>
                            </div>
                        </>
                    )}
                </form>

                {/* Current Task — milik tab aktif */}
                {currentTask && (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                        <div className="flex items-start justify-between gap-4 mb-4">
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                    <StatusBadge status={currentTask.status} />
                                    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 capitalize">
                                        {activeAgent}
                                    </span>
                                    {currentTask.selectedRag && (
                                        <span className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-950/40 dark:border-violet-900 dark:text-violet-400">
                                            📌 {currentTask.selectedRag.name}
                                        </span>
                                    )}
                                    <span className="text-[10px] text-slate-400 font-mono">{currentTask.id}</span>
                                </div>
                                <a href={currentTask.url} target="_blank" rel="noopener noreferrer" className="text-xs text-slate-500 dark:text-slate-400 font-mono hover:text-violet-600 dark:hover:text-violet-400 inline-flex items-center gap-1 break-all">
                                    {currentTask.url}
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                            </div>

                            <div className="flex gap-1 shrink-0">
                                {['queued', 'running'].includes(currentTask.status) && (
                                    <button onClick={() => handleCancel(activeAgent)} className="px-2.5 py-1.5 text-xs bg-red-50 text-red-600 rounded-md hover:bg-red-100 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/60 cursor-pointer">
                                        Cancel
                                    </button>
                                )}
                                <button onClick={() => setAgentTask(activeAgent, null)} className="w-8 h-8 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer" title="Tutup">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {['queued', 'running'].includes(currentTask.status) && (
                            <div className="flex flex-col items-center justify-center py-10">
                                <Loader2 className="w-8 h-8 animate-spin text-violet-600 dark:text-violet-400 mb-3" />
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {currentTask.status === 'queued' && 'Menunggu antrian...'}
                                    {currentTask.status === 'running' && 'Sedang bekerja...'}
                                </p>
                            </div>
                        )}

                        {currentTask.status === 'error' && currentTask.error && (
                            <div className="bg-red-50 border border-red-200 rounded-md p-4 dark:bg-red-950/40 dark:border-red-900">
                                <p className="text-sm font-semibold text-red-700 dark:text-red-400 mb-1">❌ Task gagal</p>
                                <p className="text-xs text-red-600 dark:text-red-400 break-words">{currentTask.error}</p>
                            </div>
                        )}

                        {currentTask.status === 'cancelled' && (
                            <div className="bg-slate-50 border border-slate-200 rounded-md p-4 dark:bg-slate-950 dark:border-slate-800">
                                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">⏹️ Task dibatalkan</p>
                            </div>
                        )}

                        {currentTask.status === 'done' && currentTask.result && (
                            <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 dark:bg-emerald-950/40 dark:border-emerald-900">
                                <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                                    ✅ {currentTask.result.message || 'Selesai'}
                                </p>
                                {currentTask.result.finalUrl && (
                                    <a href={currentTask.result.finalUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-600 hover:underline dark:text-emerald-400 font-mono break-all inline-flex items-center gap-1">
                                        {currentTask.result.finalUrl}
                                        <ExternalLink className="w-3 h-3 shrink-0" />
                                    </a>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Poller status tiap agent — jalan paralel */}
                {(['hermes', 'playwright'] as AgentKey[]).map((k) => (
                    taskState[k] && <TaskPoller
                        key={k}
                        task={taskState[k]!}
                        onUpdate={(t) => setAgentTask(k, t)}
                    />
                ))}

                {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            </div>
        </AdminLayout>
    );
}

/**
 * Poll status task aktif untuk satu agent. Render null — hanya efek polling.
 */
function TaskPoller({ task, onUpdate }: { task: Task; onUpdate: (t: Task) => void }) {
    useEffect(() => {
        if (!['queued', 'running'].includes(task.status)) return;

        let cancelled = false;

        const poll = async () => {
            const { ok, status, data } = await apiFetch(
                `/api/admin/automation/status?id=${encodeURIComponent(task.id)}`
            );
            if (cancelled) return;
            if (handleAuthError(status)) return;

            if (ok) {
                onUpdate(data);
                if (['queued', 'running'].includes(data.status)) {
                    setTimeout(poll, 3000);
                }
            } else {
                setTimeout(poll, 5000);
            }
        };

        const timer = setTimeout(poll, 1000);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [task.id, task.status]);

    return null;
}

function StatusBadge({ status }: { status: string }) {
    const config: Record<string, { label: string; color: string; icon: any }> = {
        queued: { label: 'Queued', color: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900', icon: Clock },
        running: { label: 'Running', color: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900', icon: Loader2 },
        done: { label: 'Done', color: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900', icon: CheckCircle2 },
        error: { label: 'Error', color: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900', icon: XCircle },
        cancelled: { label: 'Cancelled', color: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700', icon: AlertCircle },
    };
    const c = config[status] || config.queued;
    const Icon = c.icon;
    return (
        <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium shrink-0 ${c.color}`}>
            <Icon className={`w-3 h-3 ${status === 'running' ? 'animate-spin' : ''}`} />
            {c.label}
        </span>
    );
}
