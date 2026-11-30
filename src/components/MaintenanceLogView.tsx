import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { MaintenanceLog, MaintenanceType } from '../types/maintenance';
import { formatInt, formatNumber } from '../utils/kpiEngine';

interface MaintenanceLogViewProps {
  logs: MaintenanceLog[];
  onOpenNewLog: () => void;
  onSelectEquipment: (id: string) => void;
}

export function MaintenanceLogView({
  logs,
  onOpenNewLog,
  onSelectEquipment,
}: MaintenanceLogViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | MaintenanceType>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (typeFilter !== 'all' && l.type !== typeFilter) return false;
      if (!q) return true;
      return (
        l.equipmentCode.toLowerCase().includes(q) ||
        l.equipmentName.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q) ||
        l.technician.toLowerCase().includes(q)
      );
    });
  }, [logs, typeFilter, search]);

  const totalDowntime = filtered.reduce((s, l) => s + l.downtimeHours, 0);
  const totalWorkHours = filtered.reduce((s, l) => s + l.workHours, 0);
  const totalCost = filtered.reduce((s, l) => s + l.costM, 0);

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200">
        <div className="p-4">
          <div className="text-xs text-slate-500">تعداد کل دستورکارها</div>
          <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {formatInt(filtered.length)} مورد
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">مجموع توقف ثبت‌شده</div>
          <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {formatNumber(totalDowntime, 1)} ساعت
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">مجموع نفرساعت تعمیرات</div>
          <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {formatNumber(totalWorkHours, 1)} ساعت
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">مجموع هزینه ثبت‌شده</div>
          <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {formatInt(totalCost)} میلیون تومان
          </div>
        </div>
      </div>

      {/* Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              دفتر ثبت وقایع تعمیرات و توقفات تجهیزات
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              سوابق خرابی‌های اضطراری (EM)، تعمیرات اصلاحی (CM) و سرویس‌های پیشگیرانه (PM)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجو در شرح عیب یا کد..."
                className="pr-8 pl-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white w-52"
              />
            </div>

            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md border border-slate-200">
              {(
                [
                  ['all', 'همه'],
                  ['EM', 'اضطراری EM'],
                  ['CM', 'اصلاحی CM'],
                  ['PM', 'پیشگیرانه PM'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setTypeFilter(val)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    typeFilter === val
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenNewLog}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ثبت رویداد جدید</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            هیچ گزارشی مطابق فیلتر انتخابی یافت نشد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 pr-4 pl-2">تاریخ</th>
                  <th className="py-2.5 px-2">تجهیز</th>
                  <th className="py-2.5 px-2">نوع / ریشه</th>
                  <th className="py-2.5 px-2">شرح فعالیت و عیب</th>
                  <th className="py-2.5 px-2 text-left">توقف</th>
                  <th className="py-2.5 px-2 text-left">نفرساعت</th>
                  <th className="py-2.5 pl-4 pr-2 text-left">هزینه (م‌ت)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((log) => {
                  const typeLabel =
                    log.type === 'EM'
                      ? 'اضطراری (EM)'
                      : log.type === 'CM'
                      ? 'اصلاحی (CM)'
                      : 'پیشگیرانه (PM)';
                  const typeColor =
                    log.type === 'EM'
                      ? 'text-red-700 font-semibold'
                      : log.type === 'CM'
                      ? 'text-amber-700 font-medium'
                      : 'text-emerald-700 font-medium';

                  return (
                    <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 pr-4 pl-2 font-mono text-[11px] text-slate-600 tabular-nums whitespace-nowrap">
                        {log.date}
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectEquipment(log.equipmentId)}
                          className="text-right hover:text-blue-700 transition-colors"
                        >
                          <span className="font-mono font-semibold text-slate-800">
                            {log.equipmentCode}
                          </span>
                          <span className="text-slate-300 mx-1.5">·</span>
                          <span className="font-medium text-slate-900">{log.equipmentName}</span>
                        </button>
                        <div className="text-[11px] text-slate-500">{log.unit}</div>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <div className={typeColor}>{typeLabel}</div>
                        <div className="text-[11px] text-slate-500">{log.category}</div>
                      </td>
                      <td className="py-2.5 px-2 max-w-md">
                        <p className="text-slate-800 leading-relaxed">{log.description}</p>
                        <div className="text-[11px] text-slate-500 mt-0.5">{log.technician}</div>
                      </td>
                      <td className="py-2.5 px-2 text-left tabular-nums text-slate-800 whitespace-nowrap">
                        {formatNumber(log.downtimeHours, 1)} ساعت
                      </td>
                      <td className="py-2.5 px-2 text-left tabular-nums text-slate-700 whitespace-nowrap">
                        {formatNumber(log.workHours, 1)}
                      </td>
                      <td className="py-2.5 pl-4 pr-2 text-left tabular-nums text-slate-800">
                        {formatInt(log.costM)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
