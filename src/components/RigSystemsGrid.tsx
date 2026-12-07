import { UnitKPIs } from '../types/maintenance';
import { formatInt, formatNumber } from '../utils/kpiEngine';

export const STANDARD_RIG_SYSTEM_META: Array<{
  name: string;
  englishName: string;
  scope: string;
}> = [
  {
    name: 'سیستم قدرت (Power System)',
    englishName: 'Power System',
    scope: 'دیزل ژنراتورها، تابلوهای SCR/VFD و توزیع نیرو',
  },
  {
    name: 'سیستم بالابری (Hoisting System)',
    englishName: 'Hoisting System',
    scope: 'دراوورکس، دکل مشبک، تاج‌بلوک، قلاب متحرک و ترمز',
  },
  {
    name: 'سیستم دوار (Rotating System)',
    englishName: 'Rotating System',
    scope: 'تاپ درایو، میز دوار، کلی و هرزگرد حفاری',
  },
  {
    name: 'سیستم گردش سیال (Circulating System)',
    englishName: 'Circulating System',
    scope: 'پمپ‌های گل فشارقوی، شیکرها و سیستم تصفیه گل',
  },
  {
    name: 'سیستم کنترل چاه (Well Control System)',
    englishName: 'Well Control / BOP',
    scope: 'فورانگیرهای BOP، یونیت کوومی و چوک منیفولد',
  },
  {
    name: 'سیستم ابزاردقیق و یوتیلیتی (Auxiliary & Instrumentation)',
    englishName: 'Instrumentation & Aux',
    scope: 'کمپرسور هوای دکل، ابزاردقیق حفاری و پایش گاز H2S',
  },
];

interface RigSystemsGridProps {
  unitBreakdown: UnitKPIs[];
  activeUnitScope: string;
  onSelectUnit: (unit: string) => void;
}

export function RigSystemsGrid({
  unitBreakdown,
  activeUnitScope,
  onSelectUnit,
}: RigSystemsGridProps) {
  if (unitBreakdown.length === 0) return null;

  // Order systems according to standard IADC sequence first, then any custom units
  const standardOrder = STANDARD_RIG_SYSTEM_META.map((s) => s.name);
  const sortedUnits = [...unitBreakdown].sort((a, b) => {
    const idxA = standardOrder.indexOf(a.unit);
    const idxB = standardOrder.indexOf(b.unit);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.unit.localeCompare(b.unit, 'fa');
  });

  return (
    <section
      aria-label="تقسیم‌بندی بر اساس سیستم‌های استاندارد دکل حفاری"
      className="bg-white/95 border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            تقسیم‌بندی تجهیزات بر اساس سیستم‌های استاندارد دکل حفاری (IADC / API)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            برای پایش شاخص‌ها و تجهیزات هر سیستم به‌صورت مجزا، روی کارت همان سیستم کلیک کنید
          </p>
        </div>

        {activeUnitScope !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectUnit('all')}
            className="px-3 py-1.5 text-xs font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap"
          >
            نمایش همه سیستم‌های دکل
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-px bg-slate-200">
        {sortedUnits.map((u, idx) => {
          const meta = STANDARD_RIG_SYSTEM_META.find((m) => m.name === u.unit);
          const isSelected = activeUnitScope === u.unit;
          const availColor =
            u.availability >= 95
              ? 'text-emerald-700'
              : u.availability >= 90
              ? 'text-amber-700'
              : 'text-red-700';

          return (
            <button
              key={u.unit}
              type="button"
              onClick={() => onSelectUnit(isSelected ? 'all' : u.unit)}
              className={`text-right p-4 transition-colors flex flex-col justify-between gap-3 cursor-pointer ${
                isSelected
                  ? 'bg-blue-50/90 ring-1 ring-inset ring-blue-600'
                  : 'bg-white hover:bg-slate-50'
              }`}
            >
              <div className="w-full">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 leading-snug">
                      {String(idx + 1).padStart(2, '0')}. {u.unit}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 truncate">
                      {meta ? meta.scope : 'زیرمجموعه تجهیزات عملیاتی'}
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-600 tabular-nums whitespace-nowrap shrink-0">
                    {formatInt(u.equipmentCount)} تجهیز
                  </span>
                </div>
              </div>

              <div className="w-full pt-2.5 border-t border-slate-100 grid grid-cols-4 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-400 block">دسترس‌پذیری</span>
                  <span className={`font-bold tabular-nums ${availColor}`}>
                    {formatNumber(u.availability, 1)}٪
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">OEE</span>
                  <span className="font-semibold tabular-nums text-slate-800">
                    {formatNumber(u.oee, 1)}٪
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">MTBF</span>
                  <span className="font-semibold tabular-nums text-slate-800">
                    {formatNumber(u.mtbf, 0)}h
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">MTTR</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      u.mttr > 8 ? 'text-red-700' : 'text-slate-800'
                    }`}
                  >
                    {formatNumber(u.mttr, 1)}h
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
