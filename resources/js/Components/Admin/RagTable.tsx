// resources/js/Components/Admin/RagTable.jsx

import { Link } from '@inertiajs/react';
import { Pencil, Trash2, Eye, EyeOff } from 'lucide-react';

export function RagTable({ rags, onToggle, onDelete }) {
  if (rags.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center mb-3">
          <span className="text-xl">📌</span>
        </div>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Belum ada RAG
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Klik "Tambah RAG" untuk membuat template pertama
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                Nama
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                Domain
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                Prompt
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                Status
              </th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            {rags.map((rag) => (
              <tr
                key={rag.id}
                className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="px-4 py-3">
                  <div>
                    {/* ⭐ Tanpa 📌 */}
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {rag.name}
                    </p>
                    {rag.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {rag.description}
                      </p>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                    {rag.domain}
                  </span>
                </td>
                <td className="px-4 py-3 max-w-xs">
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {rag.prompt}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`
                      inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium
                      ${rag.is_active === 1
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900'
                        : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700'
                      }
                    `}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {rag.is_active === 1 ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => onToggle(rag)}
                      className="
                        w-8 h-8 flex items-center justify-center rounded-md
                        text-slate-500 hover:bg-slate-100 hover:text-slate-700
                        dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200
                        transition-colors
                      "
                      title={rag.is_active === 1 ? 'Nonaktifkan' : 'Aktifkan'}
                    >
                      {rag.is_active === 1 ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>

                    <Link
                      href={`/admin/rags/${rag.id}/edit`}
                      className="
                        w-8 h-8 flex items-center justify-center rounded-md
                        text-slate-500 hover:bg-slate-100 hover:text-slate-700
                        dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200
                        transition-colors
                      "
                      title="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </Link>

                    <button
                      onClick={() => onDelete(rag)}
                      className="
                        w-8 h-8 flex items-center justify-center rounded-md
                        text-red-500 hover:bg-red-50 hover:text-red-700
                        dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300
                        transition-colors
                      "
                      title="Hapus"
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
  );
}