import { useState } from 'react';
import { HelpCircle, CheckCircle2, AlertTriangle, AlertOctagon } from 'lucide-react';
import { PlantKPIs } from '../types/maintenance';
import { formatInt, formatNumber } from '../utils/kpiEngine';

interface KpiSummaryStripProps {
  kpis: PlantKPIs;
}

interface KpiItem {
  id: string;
  label: string;
  englishCode: string;
  value: string;
  unit: string;
  targetLabel: string;
  state: 'good' | 'warn' | 'bad';
  formula: string;
  subtext: string;
}

export function KpiSummaryStrip({ kpis }: KpiSummaryStripProps) {
  const [openFormulaId, setOpenFormulaId] = useState<string | null>(null);

  const items: KpiItem[] = [
    {
      id: 'availability',
      label: 'دسترس‌پذیری عملیاتی',
      englishCode: 'Availability',
      value: formatNumber(kpis.availability, 1),
      unit: '٪',
      targetLabel: 'هدف استاندارد: ≥ ۹۵٪',
      state: kpis.availability >= 95 ? 'good' : kpis.availability >= 90 ? 'warn' : 'bad',
      formula: '(ساعت برنامه‌ریزی‌شده − مجموع توقفات) ÷ ساعت برنامه‌ریزی‌شده × ۱۰۰',
      subtext: `${formatInt(kpis.totalUptimeHours)} از ${formatInt(kpis.totalScheduledHours)} ساعت`,
    },
    {
      id: 'mtbf',
      label: 'میانگین فاصله بین خرابی‌ها',
      englishCode: 'MTBF',
      value: formatNumber(kpis.mtbf, 1),
      unit: 'ساعت',
      targetLabel: 'هدف: روند افزایشی',
      state: kpis.mtbf >= 400 ? 'good' : kpis.mtbf >= 200 ? 'warn' : 'bad',
      formula: 'مجموع ساعات کارکرد مفید ÷ تعداد خرابی‌های اضطراری',
      subtext: `مجموع ${formatInt(kpis.totalFailures)} خرابی ثبت‌شده`,
    },
    {
      id: 'mttr',
      label: 'میانگین زمان تا تعمیر',
      englishCode: 'MTTR',
      value: formatNumber(kpis.mttr, 1),
      unit: 'ساعت',
      targetLabel: 'هدف استاندارد: ≤ ۴ ساعت',
      state: kpis.mttr <= 4 ? 'good' : kpis.mttr <= 8 ? 'warn' : 'bad',
      formula: 'مجموع ساعات توقف اضطراری ÷ تعداد خرابی‌های اضطراری',
      subtext: `${formatNumber(kpis.totalCorrectiveDowntime, 0)} ساعت توقف اضطراری`,
    },
    {
      id: 'oee',
      label: 'اثربخشی کلی تجهیزات',
      englishCode: 'OEE',
      value: formatNumber(kpis.oee, 1),
      unit: '٪',
      targetLabel: 'کلاس جهانی: ≥ ۸۵٪',
      state: kpis.oee >= 85 ? 'good' : kpis.oee >= 75 ? 'warn' : 'bad',
      formula: 'دسترس‌پذیری × نرخ عملکرد × نرخ کیفیت',
      subtext: 'شاخص جامع بهره‌وری تولید',
    },
    {
      id: 'pm-compliance',
      label: 'انطباق نت پیشگیرانه',
      englishCode: 'PM Compliance',
      value: formatNumber(kpis.pmCompliance, 1),
      unit: '٪',
      targetLabel: 'هدف استاندارد: ≥ ۹۰٪',
      state: kpis.pmCompliance >= 90 ? 'good' : kpis.pmCompliance >= 80 ? 'warn' : 'bad',
      formula: 'دستورکارهای PM انجام‌شده به‌موقع ÷ کل PM برنامه‌ریزی‌شده × ۱۰۰',
      subtext: `${formatNumber(kpis.totalPlannedDowntime, 0)} ساعت توقف برنامه‌ریزی‌شده`,
    },
    {
      id: 'planned-ratio',
      label: 'نسبت نت برنامه‌ریزی‌شده',
      englishCode: 'Planned Maint. %',
      value: formatNumber(kpis.plannedMaintenanceRatio, 1),
      unit: '٪',
      targetLabel: 'هدف استاندارد: ≥ ۸۰٪',
      state:
        kpis.plannedMaintenanceRatio >= 80
          ? 'good'
          : kpis.plannedMaintenanceRatio >= 60
          ? 'warn'
          : 'bad',
      formula: 'نفرساعت نت پیشگیرانه (PM) ÷ کل نفرساعت تعمیرات (PM + CM) × ۱۰۰',
      subtext: `هزینه کل: ${formatInt(kpis.totalMaintenanceCostM)} م‌ت (${formatNumber(kpis.costToRavPercent, 2)}٪ RAV)`,
    },
  ];

  const renderStateIcon = (state: 'good' | 'warn' | 'bad') => {
    if (state === 'good') {
      return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />;
    }
    if (state === 'warn') {
      return <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />;
    }
    return <AlertOctagon className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />;
  };

  return (
    <section aria-label="شاخص‌های کلیدی تعمیرات و نگهداری" className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200">
        {items.map((item) => {
          const isFormulaOpen = openFormulaId === item.id;
          const valueColor =
            item.state === 'good'
              ? 'text-slate-900'
              : item.state === 'warn'
              ? 'text-amber-700'
              : 'text-red-700';

          return (
            <div key={item.id} className="p-4 flex flex-col justify-between gap-2 relative">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-600 truncate">{item.label}</div>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5">{item.englishCode}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenFormulaId(isFormulaOpen ? null : item.id)}
                  title="نمایش فرمول استاندارد"
                  aria-label={`نمایش فرمول ${item.label}`}
                  className="p-1 text-slate-400 hover:text-blue-700 rounded transition-colors shrink-0"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-baseline gap-1.5 my-1">
                <span className={`text-2xl font-bold tabular-nums tracking-tight ${valueColor}`}>
                  {item.value}
                </span>
                <span className="text-xs font-medium text-slate-500">{item.unit}</span>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-col gap-1">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                  {renderStateIcon(item.state)}
                  <span className="truncate">{item.targetLabel}</span>
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums truncate">{item.subtext}</div>
              </div>

              {isFormulaOpen && (
                <div className="mt-2 pt-2 border-t border-blue-100 text-[11px] leading-relaxed text-blue-900 bg-blue-50/70 p-2 rounded">
                  <span className="font-semibold block mb-0.5">فرمول محاسبه:</span>
                  {item.formula}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
