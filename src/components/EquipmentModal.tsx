import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CriticalityLevel, Equipment, EquipmentStatus } from '../types/maintenance';
import { calculateEquipmentKPIs, formatNumber } from '../utils/kpiEngine';
import { STANDARD_RIG_SYSTEM_META } from './RigSystemsGrid';

interface EquipmentModalProps {
  isOpen: boolean;
  editingEquipment: Equipment | null;
  existingUnits: string[];
  onClose: () => void;
  onSave: (equipment: Equipment) => void;
}

const DEFAULT_FORM: Omit<Equipment, 'id'> = {
  code: '',
  name: '',
  unit: 'واحد تولید ۱',
  criticality: 'A',
  manufacturer: '',
  model: '',
  powerSpec: '',
  installYear: 1400,
  replacementValueM: 5000,
  status: 'operational',
  scheduledHours: 1800,
  unplannedFailures: 1,
  correctiveDowntimeHours: 6,
  plannedPmDowntimeHours: 12,
  pmScheduledCount: 10,
  pmCompletedOnTimeCount: 9,
  pmTotalHours: 32,
  cmTotalHours: 12,
  performanceRate: 94,
  qualityRate: 98.5,
  maintenanceCostM: 65,
};

export function EquipmentModal({
  isOpen,
  editingEquipment,
  existingUnits,
  onClose,
  onSave,
}: EquipmentModalProps) {
  const [form, setForm] = useState<Omit<Equipment, 'id'>>(DEFAULT_FORM);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (editingEquipment) {
      const { id: _id, ...rest } = editingEquipment;
      setForm(rest);
    } else {
      setForm({
        ...DEFAULT_FORM,
        unit: existingUnits[0] ?? 'واحد تولید ۱',
      });
    }
    setError('');
  }, [editingEquipment, isOpen, existingUnits]);

  if (!isOpen) return null;

  const previewKpis = calculateEquipmentKPIs({ id: 'preview', ...form });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      setError('لطفاً کد تجهیز و نام تجهیز را وارد کنید.');
      return;
    }
    if (form.scheduledHours <= 0) {
      setError('ساعات کارکرد برنامه‌ریزی‌شده باید بزرگ‌تر از صفر باشد.');
      return;
    }
    if (form.correctiveDowntimeHours + form.plannedPmDowntimeHours > form.scheduledHours) {
      setError('مجموع ساعات توقف نمی‌تواند از ساعات کارکرد برنامه‌ریزی‌شده بیشتر باشد.');
      return;
    }

    onSave({
      id: editingEquipment ? editingEquipment.id : `eq-${Date.now()}`,
      ...form,
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      unit: form.unit.trim() || 'واحد عمومی',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={editingEquipment ? 'ویرایش مشخصات تجهیز' : 'ثبت تجهیز جدید'}
    >
      <div
        className="bg-white border border-slate-200 rounded-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {editingEquipment ? `ویرایش مشخصات ${editingEquipment.code}` : 'ثبت تجهیز جدید در کارخانه'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              اطلاعات فنی و داده‌های دوره تجهیز را وارد کنید تا شاخص‌های استاندارد محاسبه شوند
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-3 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          {/* Live Calculated Preview Bar */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <span className="text-slate-500 block text-[11px]">دسترس‌پذیری</span>
              <span className="font-bold tabular-nums text-slate-900">
                {formatNumber(previewKpis.availability, 1)}٪
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">MTBF</span>
              <span className="font-bold tabular-nums text-slate-900">
                {formatNumber(previewKpis.mtbf, 0)} ساعت
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">MTTR</span>
              <span className="font-bold tabular-nums text-slate-900">
                {formatNumber(previewKpis.mttr, 1)} ساعت
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">OEE</span>
              <span className="font-bold tabular-nums text-slate-900">
                {formatNumber(previewKpis.oee, 1)}٪
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">انطباق PM</span>
              <span className="font-bold tabular-nums text-slate-900">
                {formatNumber(previewKpis.pmCompliance, 0)}٪
              </span>
            </div>
          </div>

          {/* Section 1: Identity & Engineering Specs */}
          <div>
            <h3 className="text-xs font-semibold text-slate-700 mb-3">
              ۰۱. مشخصات هویتی و فنی تجهیز
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">کد تجهیز (Asset Tag) *</label>
                <input
                  type="text"
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="مثلاً CMP-101"
                  className="w-full px-3 py-2 font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-slate-600 mb-1">نام تجهیز *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="مثلاً کمپرسور هوای فشرده اسکرو ۹۰ کیلووات"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">سیستم استاندارد دکل / واحد</label>
                <input
                  type="text"
                  list="unit-suggestions"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <datalist id="unit-suggestions">
                  {Array.from(
                    new Set([
                      ...STANDARD_RIG_SYSTEM_META.map((s) => s.name),
                      ...existingUnits,
                    ])
                  ).map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-slate-600 mb-1">رده بحرانیت</label>
                <select
                  value={form.criticality}
                  onChange={(e) =>
                    setForm({ ...form, criticality: e.target.value as CriticalityLevel })
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="A">A · حیاتی (توقف مستقیم خط)</option>
                  <option value="B">B · مهم (کاهش ظرفیت)</option>
                  <option value="C">C · عمومی (دارای جایگزین)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 mb-1">وضعیت فعلی</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as EquipmentStatus })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="operational">عملیاتی</option>
                  <option value="warning">نیازمند پایش</option>
                  <option value="maintenance">در حال تعمیر</option>
                  <option value="critical">وضعیت بحرانی</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 mb-1">سازنده</label>
                <input
                  type="text"
                  value={form.manufacturer}
                  onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                  placeholder="Atlas Copco / Siemens"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">مدل</label>
                <input
                  type="text"
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  placeholder="GA-90"
                  className="w-full px-3 py-2 font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">مشخصه فنی (توان / فشار / ظرفیت)</label>
                <input
                  type="text"
                  value={form.powerSpec}
                  onChange={(e) => setForm({ ...form, powerSpec: e.target.value })}
                  placeholder="90 kW / 8.5 bar"
                  className="w-full px-3 py-2 font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">سال نصب</label>
                <input
                  type="number"
                  value={form.installYear}
                  onChange={(e) => setForm({ ...form, installYear: Number(e.target.value) })}
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">ارزش جایگزینی RAV (میلیون تومان)</label>
                <input
                  type="number"
                  min={1}
                  value={form.replacementValueM}
                  onChange={(e) =>
                    setForm({ ...form, replacementValueM: Math.max(1, Number(e.target.value)) })
                  }
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Reliability & Downtime Metrics */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-xs font-semibold text-slate-700 mb-3">
              ۰۲. داده‌های کارکرد، خرابی و توقفات دوره
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">ساعت برنامه‌ریزی‌شده</label>
                <input
                  type="number"
                  min={1}
                  value={form.scheduledHours}
                  onChange={(e) => setForm({ ...form, scheduledHours: Number(e.target.value) })}
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">تعداد خرابی اضطراری</label>
                <input
                  type="number"
                  min={0}
                  value={form.unplannedFailures}
                  onChange={(e) =>
                    setForm({ ...form, unplannedFailures: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">توقف اضطراری (ساعت)</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={form.correctiveDowntimeHours}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      correctiveDowntimeHours: Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">توقف برنامه‌ریزی PM (ساعت)</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={form.plannedPmDowntimeHours}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      plannedPmDowntimeHours: Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Section 3: PM, OEE & Cost */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-xs font-semibold text-slate-700 mb-3">
              ۰۳. شاخص‌های PM، بهره‌وری (OEE) و هزینه تعمیرات
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">تعداد PM برنامه‌ریزی</label>
                <input
                  type="number"
                  min={0}
                  value={form.pmScheduledCount}
                  onChange={(e) =>
                    setForm({ ...form, pmScheduledCount: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">PM انجام‌شده به‌موقع</label>
                <input
                  type="number"
                  min={0}
                  value={form.pmCompletedOnTimeCount}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      pmCompletedOnTimeCount: Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">نفرساعت PM</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={form.pmTotalHours}
                  onChange={(e) =>
                    setForm({ ...form, pmTotalHours: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">نفرساعت CM/EM</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={form.cmTotalHours}
                  onChange={(e) =>
                    setForm({ ...form, cmTotalHours: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">نرخ عملکرد (Performance %)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  step="0.1"
                  value={form.performanceRate}
                  onChange={(e) => setForm({ ...form, performanceRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">نرخ کیفیت (Quality %)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  step="0.1"
                  value={form.qualityRate}
                  onChange={(e) => setForm({ ...form, qualityRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-slate-600 mb-1">هزینه تعمیرات دوره (میلیون تومان)</label>
                <input
                  type="number"
                  min={0}
                  value={form.maintenanceCostM}
                  onChange={(e) =>
                    setForm({ ...form, maintenanceCostM: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full px-3 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
            >
              {editingEquipment ? 'ذخیره تغییرات' : 'افزودن تجهیز به داشبورد'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
