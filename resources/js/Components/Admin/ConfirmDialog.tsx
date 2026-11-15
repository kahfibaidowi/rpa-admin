// resources/js/Components/Admin/ConfirmDialog.jsx

import { useEffect } from 'react';

export function ConfirmDialog({
  title,
  message,
  confirmText = 'Ya',
  cancelText = 'Batal',
  confirmDanger = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onCancel();
      if (e.key === 'Enter') onConfirm();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onCancel, onConfirm]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-xs">
        <div className="p-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1.5">
            {title}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {message}
          </p>
        </div>

        <div className="flex gap-2 justify-end px-4 py-3 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-medium rounded-md hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`
              px-3 py-1.5 text-white text-xs font-semibold rounded-md
              ${confirmDanger
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:shadow-lg'
              }
            `}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}