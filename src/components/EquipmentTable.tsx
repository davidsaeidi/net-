import { Fragment, useMemo, useState } from 'react';
import { ArrowUpDown, Plus, Search } from 'lucide-react';
import { CriticalityLevel, EquipmentStatus, EquipmentWithKPIs } from '../types/maintenance';
import { formatInt, formatNumber } from '../utils/kpiEngine';
import { CriticalityText, StatusIndicator } from './StatusBadgeText';
import { STANDARD_RIG_SYSTEM_META } from './RigSystemsGrid';

interface EquipmentTableProps {
  equipments: EquipmentWithKPIs[];
  onSelectEquipment: (id: string) => void;
  onAddEquipment: () => void;
  compactTitle?: string;
  defaultGroupBySystem?: boolean;
}

type SortField =
  | 'code'
  | 'availability'
  | 'mtbf'
  | 'mttr'
  | 'oee'
  | 'correctiveDowntimeHours'
  | 'unplannedFailures'
  | 'pmCompliance';

export function EquipmentTable({
  equipments,
  onSelectEquipment,
  onAddEquipment,
  compactTitle,
  defaultGroupBySystem = false,
}: EquipmentTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [critFilter, setCritFilter] = useState<'all' | CriticalityLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | EquipmentStatus>('all');
  const [sortField, setSortField] = useState<SortField>('availability');
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [groupBySystem, setGroupBySystem] = useState<boolean>(defaultGroupBySystem);

  const units = useMemo(
    () => Array.from(new Set(equipments.map((e) => e.unit))).sort(),
    [equipments]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return equipments
      .filter((eq) => {
        if (unitFilter !== 'all' && eq.unit !== unitFilter) return false;
        if (critFilter !== 'all' && eq.criticality !== critFilter) return false;
        if (statusFilter !== 'all' && eq.status !== statusFilter) return false;
        if (!q) return true;
        return (
          eq.code.toLowerCase().includes(q) ||
          eq.name.toLowerCase().includes(q) ||
          eq.unit.toLowerCase().includes(q) ||
          eq.manufacturer.toLowerCase().includes(q) ||
          eq.model.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let valA: number | string = 0;
        let valB: number | string = 0;
        switch (sortField) {
          case 'code':
            valA = a.code;
            valB = b.code;
            break;
          case 'availability':
            valA = a.kpis.availability;
            valB = b.kpis.availability;
            break;
          case 'mtbf':
            valA = a.kpis.mtbf;
            valB = b.kpis.mtbf;
            break;
          case 'mttr':
            valA = a.kpis.mttr;
            valB = b.kpis.mttr;
            break;
          case 'oee':
            valA = a.kpis.oee;
            valB = b.kpis.oee;
            break;
          case 'correctiveDowntimeHours':
            valA = a.correctiveDowntimeHours;
            valB = b.correctiveDowntimeHours;
            break;
          case 'unplannedFailures':
            valA = a.unplannedFailures;
            valB = b.unplannedFailures;
            break;
          case 'pmCompliance':
            valA = a.kpis.pmCompliance;
            valB = b.kpis.pmCompliance;
            break;
        }
        if (typeof valA === 'string' && typeof valB === 'string') {
          return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        return sortAsc ? Number(valA) - Number(valB) : Number(valB) - Number(valA);
      });
  }, [equipments, searchQuery, unitFilter, critFilter, statusFilter, sortField, sortAsc]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(field === 'code' || field === 'availability');
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {compactTitle ?? 'فهرست تجهیزات و شاخص‌های عملکردی تک‌تجهیز'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            نمایش {formatInt(filtered.length)} از {formatInt(equipments.length)} تجهیز · برای مشاهده پرونده مهندسی و ثبت توقف روی سطر کلیک کنید
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجوی کد، نام یا سازنده..."
              className="pr-8 pl-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white w-52"
            />
          </div>

          {/* Unit / System Dropdown */}
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            aria-label="فیلتر بر اساس سیستم یا واحد"
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">همه سیستم‌ها / واحدها</option>
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          {/* Status Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | EquipmentStatus)}
            aria-label="فیلتر بر اساس وضعیت"
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">همه وضعیت‌ها</option>
            <option value="critical">وضعیت بحرانی</option>
            <option value="warning">نیازمند پایش</option>
            <option value="maintenance">در حال تعمیر</option>
            <option value="operational">عملیاتی</option>
          </select>

          {/* Criticality Segmented Control */}
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md border border-slate-200">
            {(['all', 'A', 'B', 'C'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setCritFilter(lvl)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  critFilter === lvl
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl === 'all' ? 'همه رده‌ها' : `رده ${lvl}`}
              </button>
            ))}
          </div>

          {/* Group by System Segmented Toggle */}
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => setGroupBySystem(true)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                groupBySystem
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              تفکیک سیستمی
            </button>
            <button
              type="button"
              onClick={() => setGroupBySystem(false)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                !groupBySystem
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              نمایش یکجا
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {equipments.length === 0 ? (
        <div className="py-16 px-4 text-center">
          <p className="text-sm font-medium text-slate-700">
            هنوز هیچ تجهیزی در سامانه ثبت نشده است.
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            مشخصات تجهیزات کارخانه را به‌صورت تکی وارد کنید یا فایل اکسل/CSV تجهیزات را بارگذاری نمایید.
          </p>
          <button
            type="button"
            onClick={onAddEquipment}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>ثبت اولین تجهیز</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-12 px-4 text-center text-xs text-slate-500">
          تجهیزی مطابق با فیلترهای انتخاب‌شده یافت نشد.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 pr-4 pl-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('code')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>کد و مشخصات تجهیز</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </button>
                </th>
                <th className="py-2.5 px-2 whitespace-nowrap">سیستم / رده</th>
                <th className="py-2.5 px-2 whitespace-nowrap">وضعیت</th>
                <th className="py-2.5 px-2 text-left whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('availability')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>دسترس‌پذیری</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </button>
                </th>
                <th className="py-2.5 px-2 text-left whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('oee')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>OEE</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </button>
                </th>
                <th className="py-2.5 px-2 text-left whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('mtbf')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>MTBF</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </button>
                </th>
                <th className="py-2.5 px-2 text-left whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('mttr')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>MTTR</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </button>
                </th>
                <th className="py-2.5 px-2 text-left whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('unplannedFailures')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>خرابی</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </button>
                </th>
                <th className="py-2.5 px-2 text-left whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('correctiveDowntimeHours')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>توقف اضطراری</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </button>
                </th>
                <th className="py-2.5 pl-4 pr-2 text-left whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('pmCompliance')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>انطباق PM</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {(() => {
                const renderRow = (eq: EquipmentWithKPIs) => {
                  const availColor =
                    eq.kpis.availability >= 95
                      ? 'text-emerald-700'
                      : eq.kpis.availability >= 90
                      ? 'text-amber-700'
                      : 'text-red-700';

                  return (
                    <tr
                      key={eq.id}
                      onClick={() => onSelectEquipment(eq.id)}
                      className="hover:bg-slate-50/90 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 pr-4 pl-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                            {eq.code}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-medium text-slate-900 truncate max-w-[230px]">
                            {eq.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[300px]">
                          {eq.manufacturer} {eq.model !== '-' ? eq.model : ''}
                          {eq.powerSpec !== '-' ? ` · ${eq.powerSpec}` : ''}
                        </div>
                      </td>

                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <div className="text-slate-800">{eq.unit}</div>
                        <div className="mt-0.5">
                          <CriticalityText level={eq.criticality} />
                        </div>
                      </td>

                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <StatusIndicator status={eq.status} />
                      </td>

                      <td className={`py-2.5 px-2 text-left tabular-nums font-semibold ${availColor}`}>
                        {formatNumber(eq.kpis.availability, 1)}٪
                      </td>

                      <td className="py-2.5 px-2 text-left tabular-nums text-slate-800">
                        {formatNumber(eq.kpis.oee, 1)}٪
                      </td>

                      <td className="py-2.5 px-2 text-left tabular-nums text-slate-700 whitespace-nowrap">
                        {formatNumber(eq.kpis.mtbf, 0)} ساعت
                      </td>

                      <td
                        className={`py-2.5 px-2 text-left tabular-nums whitespace-nowrap ${
                          eq.kpis.mttr > 8 ? 'text-red-700 font-medium' : 'text-slate-700'
                        }`}
                      >
                        {formatNumber(eq.kpis.mttr, 1)} ساعت
                      </td>

                      <td className="py-2.5 px-2 text-left tabular-nums text-slate-800">
                        {formatInt(eq.unplannedFailures)}
                      </td>

                      <td className="py-2.5 px-2 text-left tabular-nums text-slate-800 whitespace-nowrap">
                        {formatNumber(eq.correctiveDowntimeHours, 1)} ساعت
                      </td>

                      <td
                        className={`py-2.5 pl-4 pr-2 text-left tabular-nums font-medium ${
                          eq.kpis.pmCompliance >= 90 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {formatNumber(eq.kpis.pmCompliance, 0)}٪
                      </td>
                    </tr>
                  );
                };

                if (!groupBySystem) {
                  return filtered.map(renderRow);
                }

                const grouped = new Map<string, EquipmentWithKPIs[]>();
                for (const item of filtered) {
                  const list = grouped.get(item.unit) ?? [];
                  list.push(item);
                  grouped.set(item.unit, list);
                }

                const standardOrder = STANDARD_RIG_SYSTEM_META.map((s) => s.name);
                const sortedGroups = Array.from(grouped.entries()).sort(([nameA], [nameB]) => {
                  const idxA = standardOrder.indexOf(nameA);
                  const idxB = standardOrder.indexOf(nameB);
                  if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                  if (idxA !== -1) return -1;
                  if (idxB !== -1) return 1;
                  return nameA.localeCompare(nameB, 'fa');
                });

                return sortedGroups.map(([systemName, items]) => {
                  const sched = items.reduce((s, i) => s + i.scheduledHours, 0);
                  const up = items.reduce((s, i) => s + i.kpis.uptimeHours, 0);
                  const sysAvail = sched > 0 ? (up / sched) * 100 : 0;

                  return (
                    <Fragment key={systemName}>
                      <tr className="bg-slate-100/80 border-y border-slate-200">
                        <td colSpan={10} className="py-2 px-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">
                              {systemName}
                            </span>
                            <span className="text-[11px] text-slate-600 tabular-nums">
                              {formatInt(items.length)} تجهیز · دسترس‌پذیری سیستم:{' '}
                              <span
                                className={`font-semibold ${
                                  sysAvail >= 95
                                    ? 'text-emerald-700'
                                    : sysAvail >= 90
                                    ? 'text-amber-700'
                                    : 'text-red-700'
                                }`}
                              >
                                {formatNumber(sysAvail, 1)}٪
                              </span>
                            </span>
                          </div>
                        </td>
                      </tr>
                      {items.map(renderRow)}
                    </Fragment>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
