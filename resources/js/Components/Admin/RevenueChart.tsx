// resources/js/Components/Admin/RevenueChart.jsx

export function RevenueChart() {
  const data = [40, 55, 45, 70, 65, 85, 75, 90, 80, 95, 88, 100];
  const max = Math.max(...data);

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Task Activity
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            12 bulan terakhir
          </p>
        </div>
        <select className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-600 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <option>2026</option>
          <option>2025</option>
        </select>
      </div>

      <div className="flex items-end gap-1.5 h-40">
        {data.map((val, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group">
            <div className="relative w-full">
              <div
                className="w-full rounded-t bg-gradient-to-t from-violet-600 to-indigo-500 transition-all duration-200 group-hover:from-violet-500 group-hover:to-indigo-400"
                style={{ height: `${(val / max) * 130}px` }}
              />
            </div>
            <span className="text-[10px] text-slate-400 dark:text-slate-500">
              {['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'][i]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}