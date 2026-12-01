import { Head, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { AdminLayout } from '../../Layouts/AdminLayout';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import TelegramLinkForm from './Partials/TelegramLinkForm';
import { Toast, ToastType } from '../../Components/Admin/Toast';
import { User, Lock, Send, Trash2, Key } from 'lucide-react';
import ExtensionKeyManager from './Partials/ExtensionKeyManager'; // Import komponen baru

interface EditProps {
    mustVerifyEmail: boolean;
    status?: string;
}

type Tab = 'profile' | 'password' | 'telegram' | 'extension' | 'delete';

const TABS: { key: Tab; label: string; icon: any; userOnly?: boolean }[] = [
    { key: 'profile', label: 'Profil', icon: User },
    { key: 'password', label: 'Password', icon: Lock },
    { key: 'telegram', label: 'Telegram', icon: Send, userOnly: true },
    { key: 'extension', label: 'Kunci Ekstensi', icon: Key, userOnly: true },
    { key: 'delete', label: 'Hapus Akun', icon: Trash2 },
];

export default function Edit({ mustVerifyEmail, status }: EditProps) {
    const { auth, flash } = usePage().props as any;
    const isAdmin = auth?.user?.is_admin === true;

    // Telegram & Kunci Ekstensi khusus role user — sembunyikan tab untuk admin.
    const tabs = TABS.filter((t) => !t.userOnly || !isAdmin);

    const [activeTab, setActiveTab] = useState<Tab>('profile');
    const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(null);

    useEffect(() => {
        if (flash?.success) setToast({ type: 'success', message: flash.success });
        else if (flash?.error) setToast({ type: 'error', message: flash.error });
    }, [flash]);

    const showToast = (type: ToastType, message: string) => {
        setToast({ type, message });
    };

    return (
        <AdminLayout>
            <Head title="Profil" />

            <div className="max-w-3xl space-y-4">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        Profil
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Kelola informasi akun dan password Anda
                    </p>
                </div>

                <div className="border-b border-slate-200 dark:border-slate-800">
                    <nav className="flex gap-1 -mb-px">
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const active = activeTab === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    onClick={() => setActiveTab(tab.key)}
                                    className={`
                                        inline-flex items-center gap-2 px-4 py-2.5
                                        text-sm font-medium border-b-2 transition-colors
                                        ${
                                            active
                                                ? 'border-violet-600 text-violet-600 dark:border-violet-400 dark:text-violet-400'
                                                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:border-slate-700'
                                        }
                                    `}
                                >
                                    <Icon className="w-4 h-4" />
                                    {tab.label}
                                </button>
                            );
                        })}
                    </nav>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    {activeTab === 'profile' && (
                        <UpdateProfileInformationForm
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                            showToast={showToast}
                        />
                    )}
                    {activeTab === 'password' && (
                        <UpdatePasswordForm showToast={showToast} />
                    )}
                    {activeTab === 'telegram' && (
                        <TelegramLinkForm showToast={showToast} />
                    )}
                    {activeTab === 'extension' && (
                        <ExtensionKeyManager showToast={showToast} />
                    )}
                    {activeTab === 'delete' && (
                        <DeleteUserForm showToast={showToast} />
                    )}
                </div>
            </div>

            {toast && (
                <Toast
                    type={toast.type}
                    message={toast.message}
                    onClose={() => setToast(null)}
                />
            )}
        </AdminLayout>
    );
}