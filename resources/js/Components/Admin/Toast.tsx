import { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning';

interface ToastProps {
    type: ToastType;
    message: string;
    onClose: () => void;
    duration?: number;
}

const CONFIG: Record<ToastType, { icon: any; classes: string }> = {
    success: {
        icon: CheckCircle2,
        classes:
            'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/90 dark:border-emerald-800 dark:text-emerald-300',
    },
    error: {
        icon: XCircle,
        classes:
            'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/90 dark:border-red-800 dark:text-red-300',
    },
    warning: {
        icon: AlertTriangle,
        classes:
            'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/90 dark:border-amber-800 dark:text-amber-300',
    },
};

export function Toast({ type, message, onClose, duration = 4000 }: ToastProps) {
    const { icon: Icon, classes } = CONFIG[type];

    useEffect(() => {
        const timer = setTimeout(onClose, duration);
        return () => clearTimeout(timer);
    }, [onClose, duration]);

    return (
        <div
            className={`
                fixed bottom-6 left-1/2 -translate-x-1/2 z-[100]
                flex items-center gap-2.5 rounded-lg border px-4 py-2.5
                shadow-lg backdrop-blur-sm text-sm font-medium
                transition-all duration-300 ease-out
                ${classes}
            `}
            role="alert"
        >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="max-w-xs">{message}</span>
            <button
                onClick={onClose}
                className="ml-1 shrink-0 opacity-60 hover:opacity-100 transition-opacity"
                aria-label="Tutup"
            >
                <X className="w-3.5 h-3.5" />
            </button>
        </div>
    );
}