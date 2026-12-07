import { useEffect } from 'react';
import { X, Edit3, Trash2, Wrench, AlertTriangle, Cpu } from 'lucide-react';
import { EquipmentWithKPIs, MaintenanceLog } from '../types/maintenance';
import { formatInt, formatNumber } from '../utils/kpiEngine';
import { CriticalityText, StatusIndicator } from './StatusBadgeText';

interface EquipmentDetailDrawerProps {
  equipment: EquipmentWithKPIs | null;
  logs: MaintenanceLog[];
  onClose: () => void;
  onEdit: (equipment: EquipmentWithKPIs) => void;
  onDelete: (id: string) => void;
  onLogWorkOrder: (equipmentId: string, defaultType: 'EM' | 'PM') => void;
  onAnalyzeWithAvalai: (equipmentId: string) => void;
}

export function EquipmentDetailDrawer({
  equipment,
  logs,
  onClose,
  onEdit,
  onDelete,
  onLogWorkOrder,
  onAnalyzeWithAvalai,
}: EquipmentDetailDrawerProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (equipment) {
      window.addEventListener('keydown', onKey);
    }
    return () => window.removeEventListener('keydown', onKey);
  }, [equipment, onClose]);

  if (!equipment) return null;

  const assetLogs = logs.filter((l) => l.equipmentId === equipment.id);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`پرونده فنی تجهیز ${equipment.code}`}
    >
      <div
        className="w-full max-w-xl bg-white h-full overflow-y-auto border-r border-slate-200 shadow-xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 sticky top-0 bg-white z-10">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-800">{equipment.code}</span>
              <span aria-hidden="true">·</span>
              <span>{equipment.unit}</span>
              <span aria-hidden="true">·</span>
              <CriticalityText level={equipment.criticality} />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-1 truncate">{equipment.name}</h2>
            <div className="mt-1.5">
              <StatusIndicator status={equipment.status} />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پرونده"
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onLogWorkOrder(equipment.id, 'EM')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md transition-colors whitespace-nowrap"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>ثبت خرابی / توقف اضطراری</span>
            </button>
            <button
              type="button"
              onClick={() => onLogWorkOrder(equipment.id, 'PM')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>ثبت سرویس پیشگیرانه (PM)</span>
            </button>
            <button
              type="button"
              onClick={() => onEdit(equipment)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>ویرایش مشخصات</span>
            </button>
            <button
              type="button"
              onClick={() => onAnalyzeWithAvalai(equipment.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>تحلیل مهندسی با AvalAI</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onDelete(equipment.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md transition-colors mr-auto whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف</span>
            </button>
          </div>

          {/* Standard KPIs Grid */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              شاخص‌های استاندارد قابلیت اطمینان و نت (دوره جاری)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-slate-200 border border-slate-200 rounded-md overflow-hidden">
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">دسترس‌پذیری عملیاتی</div>
                <div className="text-base font-bold tabular-nums text-slate-900 mt-0.5">
                  {formatNumber(equipment.kpis.availability, 2)}٪
                </div>
              </div>
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">دسترس‌پذیری ذاتی (Ai)</div>
                <div className="text-base font-bold tabular-nums text-slate-900 mt-0.5">
                  {formatNumber(equipment.kpis.inherentAvailability, 2)}٪
                </div>
              </div>
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">اثربخشی کلی (OEE)</div>
                <div className="text-base font-bold tabular-nums text-slate-900 mt-0.5">
                  {formatNumber(equipment.kpis.oee, 1)}٪
                </div>
              </div>
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">MTBF</div>
                <div className="text-base font-bold tabular-nums text-slate-900 mt-0.5">
                  {formatNumber(equipment.kpis.mtbf, 1)} ساعت
                </div>
              </div>
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">MTTR</div>
                <div className="text-base font-bold tabular-nums text-slate-900 mt-0.5">
                  {formatNumber(equipment.kpis.mttr, 2)} ساعت
                </div>
              </div>
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">نرخ خرابی (λ / 1000h)</div>
                <div className="text-base font-bold tabular-nums text-slate-900 mt-0.5">
                  {formatNumber(equipment.kpis.failureRatePer1000h, 2)}
                </div>
              </div>
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">انطباق برنامه PM</div>
                <div className="text-base font-bold tabular-nums text-slate-900 mt-0.5">
                  {formatNumber(equipment.kpis.pmCompliance, 1)}٪
                </div>
              </div>
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">نسبت نت برنامه‌ریزی‌شده</div>
                <div className="text-base font-bold tabular-nums text-slate-900 mt-0.5">
                  {formatNumber(equipment.kpis.plannedRatio, 1)}٪
                </div>
              </div>
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">هزینه نت به ارزش (RAV)</div>
                <div className="text-base font-bold tabular-nums text-slate-900 mt-0.5">
                  {formatNumber(equipment.kpis.costToRavPercent, 2)}٪
                </div>
              </div>
            </div>
          </div>

          {/* Technical Specifications */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              شناسنامه و مشخصات فنی تجهیز
            </h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">سازنده / برند</dt>
                <dd className="font-medium text-slate-900">{equipment.manufacturer}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">مدل تجهیز</dt>
                <dd className="font-mono text-slate-900">{equipment.model}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">ظرفیت / توان فنی</dt>
                <dd className="font-mono text-slate-900">{equipment.powerSpec}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">سال نصب</dt>
                <dd className="tabular-nums text-slate-900">{equipment.installYear}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">ارزش جایگزینی (RAV)</dt>
                <dd className="tabular-nums text-slate-900">
                  {formatInt(equipment.replacementValueM)} م‌ت
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">ساعات کار برنامه‌ریزی</dt>
                <dd className="tabular-nums text-slate-900">
                  {formatInt(equipment.scheduledHours)} ساعت
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">نرخ عملکرد / کیفیت</dt>
                <dd className="tabular-nums text-slate-900">
                  {formatNumber(equipment.performanceRate, 1)}٪ · {formatNumber(equipment.qualityRate, 1)}٪
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">هزینه کل دوره</dt>
                <dd className="tabular-nums text-slate-900">
                  {formatInt(equipment.maintenanceCostM)} م‌ت
                </dd>
              </div>
            </dl>
          </div>

          {/* Asset Maintenance Logs */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              سوابق تعمیرات و توقفات ثبت‌شده ({formatInt(assetLogs.length)})
            </h3>
            {assetLogs.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">
                سابقه‌ای در گزارش‌های اخیر برای این تجهیز ثبت نشده است.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                {assetLogs.map((log) => (
                  <div key={log.id} className="p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {log.type === 'EM'
                          ? 'تعمیر اضطراری (EM)'
                          : log.type === 'CM'
                          ? 'تعمیر اصلاحی (CM)'
                          : 'نت پیشگیرانه (PM)'}{' '}
                        · {log.category}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {log.date}
                      </span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">{log.description}</p>
                    <div className="text-[11px] text-slate-500 tabular-nums flex flex-wrap items-center gap-3 pt-0.5">
                      <span>توقف: {formatNumber(log.downtimeHours, 1)} ساعت</span>
                      <span>·</span>
                      <span>نفرساعت: {formatNumber(log.workHours, 1)}</span>
                      <span>·</span>
                      <span>هزینه: {formatInt(log.costM)} م‌ت</span>
                      <span>·</span>
                      <span>{log.technician}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
