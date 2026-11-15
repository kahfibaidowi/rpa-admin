// resources/js/Components/Admin/RecentTable.jsx

const MOCK_TASKS = [
  { id: 'T-1042', goal: 'Login admin lalu buat user Budi', domain: 'example.com', status: 'success', duration: '32s', time: '5 menit lalu' },
  { id: 'T-1041', goal: 'Tambah tanggal lahir 10 Okt 2012', domain: 'portal.go.id', status: 'success', duration: '18s', time: '12 menit lalu' },
  { id: 'T-1040', goal: 'Update profile user', domain: 'toko-online.com', status: 'running', duration: '—', time: '1 menit lalu' },
  { id: 'T-1039', goal: 'Reset password admin', domain: 'example.com', status: 'error', duration: '8s', time: '25 menit lalu' },
  { id: 'T-1038', goal: 'Login dengan 2FA', domain: 'startup-app.io', status: 'success', duration: '45s', time: '1 jam lalu' },
];

const STATUS_STYLE = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900',
  running: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900',
  error: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900',
};

const STATUS_LABEL = {
  success: 'Success',
  running: 'Running',
  error: 'Error',
};

export function RecentTable() {
  return (
    <div className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Recent Tasks
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            5 task terakhir
          </p>
        </div>
        <button className="text-xs font-medium text-violet-600 hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300">
          Lihat semua →
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">ID</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">Goal</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">Domain</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">Status</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">Durasi</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">Waktu</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_TASKS.map((task) => (
              <tr
                key={task.id}
                className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {task.id}
                </td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300 max-w-xs truncate">
                  {task.goal}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {task.domain}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`
                      inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium
                      ${STATUS_STYLE[task.status]}
                    `}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {STATUS_LABEL[task.status]}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {task.duration}
                </td>
                <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                  {task.time}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Menampilkan 5 dari 1.240 task
        </p>
        <div className="flex items-center gap-0.5">
          <button className="h-7 px-2 rounded border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800">
            Prev
          </button>
          <button className="h-7 w-7 rounded bg-gradient-to-r from-violet-600 to-indigo-600 text-xs font-semibold text-white">
            1
          </button>
          <button className="h-7 w-7 rounded border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800">
            2
          </button>
          <button className="h-7 w-7 rounded border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800">
            3
          </button>
          <button className="h-7 px-2 rounded border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800">
            Next
          </button>
        </div>
      </div>
    </div>
  );
}