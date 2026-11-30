import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Equipment, FailureCategory, MaintenanceLog, MaintenanceType } from '../types/maintenance';

interface LogWorkOrderModalProps {
  isOpen: boolean;
  equipments: Equipment[];
  defaultEquipmentId: string | null;
  defaultType: MaintenanceType;
  onClose: () => void;
  onSubmit: (log: Omit<MaintenanceLog, 'id' | 'equipmentCode' | 'equipmentName' | 'unit'>) => void;
}

const FAILURE_CATEGORIES: FailureCategory[] = [
  'مکانیکی',
  'برقی و الکترونیک',
  'هیدرولیک و پنوماتیک',
  'ابزاردقیق و کنترل',
  'روانکاری و حرارتی',
  'خطای اپراتوری',
];

export function LogWorkOrderModal({
  isOpen,
  equipments,
  defaultEquipmentId,
  defaultType,
  onClose,
  onSubmit,
}: LogWorkOrderModalProps) {
  const [equipmentId, setEquipmentId] = useState<string>('');
  const [type, setType] = useState<MaintenanceType>('EM');
  const [category, setCategory] = useState<FailureCategory | 'سرویس دوره‌ای'>('مکانیکی');
  const [date, setDate] = useState('1405/08/29');
  const [downtimeHours, setDowntimeHours] = useState(4);
  const [workHours, setWorkHours] = useState(6);
  const [costM, setCostM] = useState(25);
  const [technician, setTechnician] = useState('تیم تعمیرات کارخانه');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setEquipmentId(defaultEquipmentId || equipments[0]?.id || '');
    setType(defaultType);
    setCategory(defaultType === 'PM' ? 'سرویس دوره‌ای' : 'مکانیکی');
    setDowntimeHours(defaultType === 'PM' ? 2 : 4);
    setWorkHours(defaultType === 'PM' ? 4 : 6);
    setCostM(defaultType === 'PM' ? 15 : 35);
    setDescription('');
  }, [isOpen, defaultEquipmentId, defaultType, equipments]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType: MaintenanceType) => {
    setType(nextType);
    if (nextType === 'PM') {
      setCategory('سرویس دوره‌ای');
    } else if (category === 'سرویس دوره‌ای') {
      setCategory('مکانیکی');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!equipmentId || !description.trim()) return;
    onSubmit({
      equipmentId,
      date: date.trim() || '1405/08/29',
      type,
      category,
      downtimeHours: Math.max(0, downtimeHours),
      workHours: Math.max(0, workHours),
      costM: Math.max(0, costM),
      description: description.trim(),
      technician: technician.trim() || 'تیم فنی',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="ثبت گزارش تعمیر یا سرویس"
    >
      <div
        className="bg-white border border-slate-200 rounded-lg w-full max-w-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">ثبت رویداد تعمیر یا نت پیشگیرانه</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ثبت این گزارش به‌صورت خودکار شاخص‌های تجهیز و کل کارخانه را به‌روزرسانی می‌کند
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div>
            <label className="block text-slate-600 mb-1">تجهیز مربوطه</label>
            <select
              value={equipmentId}
              onChange={(e) => setEquipmentId(e.target.value)}
              required
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {equipments.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.code} · {eq.name} ({eq.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 mb-1">نوع فعالیت نت</label>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as MaintenanceType)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="EM">تعمیر اضطراری / خرابی ناگهانی (EM)</option>
                <option value="CM">تعمیر اصلاحی برنامه‌ریزی‌شده (CM)</option>
                <option value="PM">نت پیشگیرانه دوره‌ای (PM)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 mb-1">دسته‌بندی ریشه عیب</label>
              {type === 'PM' ? (
                <input
                  type="text"
                  readOnly
                  value="سرویس دوره‌ای"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-slate-600"
                />
              ) : (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FailureCategory)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {FAILURE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-slate-600 mb-1">تاریخ</label>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-2.5 py-2 font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">توقف خط (ساعت)</label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={downtimeHours}
                onChange={(e) => setDowntimeHours(Number(e.target.value))}
                className="w-full px-2.5 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">نفرساعت کار</label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={workHours}
                onChange={(e) => setWorkHours(Number(e.target.value))}
                className="w-full px-2.5 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">هزینه (م‌ت)</label>
              <input
                type="number"
                min={0}
                value={costM}
                onChange={(e) => setCostM(Number(e.target.value))}
                className="w-full px-2.5 py-2 tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 mb-1">مسئول / تیم اجرایی</label>
            <input
              type="text"
              value={technician}
              onChange={(e) => setTechnician(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-slate-600 mb-1">شرح عیب و اقدام انجام‌شده *</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="شرح دقیق خرابی، قطعه تعویض‌شده یا چک‌لیست انجام‌شده..."
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              ثبت در سوابق و بروزرسانی شاخص‌ها
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
