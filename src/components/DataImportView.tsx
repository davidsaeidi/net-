import { ChangeEvent, useState } from 'react';
import { Download, FileSpreadsheet, Printer, Upload, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Equipment } from '../types/maintenance';
import {
  downloadCSVTemplate,
  exportEquipmentsToCSV,
  formatInt,
  parseCSVOrTSVToEquipments,
} from '../utils/kpiEngine';

interface DataImportViewProps {
  equipments: Equipment[];
  onImportEquipments: (imported: Equipment[], mode: 'replace' | 'append') => void;
  onLoadPreset: (presetId: string) => void;
  onClearAll: () => void;
}

const SAMPLE_PASTE = `کد تجهیز\tنام تجهیز\tواحد تولیدی\tبحرانیت\tسازنده\tمدل\tمشخصه فنی\tساعت برنامه‌ریزی‌شده\tتعداد خرابی\tساعت توقف اضطراری\tتعداد PM برنامه‌ریزی‌شده\tتعداد PM انجام‌شده به‌موقع\tنرخ عملکرد\tنرخ کیفیت\tهزینه تعمیرات
PMP-501\tپمپ سانتریفیوژ اسید\tواحد فرآیند شیمیایی\tA\tKSB\tCPK-100\t45 kW\t1800\t3\t18\t12\t11\t95\t99\t84
BLW-502\tبلوئر هوادهی اصلی\tتصفیه‌خانه صنعتی\tB\tAerzen\tGM-35S\t55 kW\t2100\t1\t4\t9\t9\t97\t100\t32`;

export function DataImportView({
  equipments,
  onImportEquipments,
  onLoadPreset,
  onClearAll,
}: DataImportViewProps) {
  const [rawInput, setRawInput] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    warnings?: string[];
  } | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      setRawInput(text);
      processText(text);
    };
    reader.readAsText(file, 'utf-8');
  };

  const processText = (textToParse: string) => {
    const { equipments: parsed, errors } = parseCSVOrTSVToEquipments(textToParse);
    if (parsed.length === 0) {
      setFeedback({
        type: 'error',
        message: errors[0] || 'هیچ ردیف معتبری استخراج نشد.',
      });
      return;
    }
    onImportEquipments(parsed, importMode);
    setFeedback({
      type: 'success',
      message: `${formatInt(parsed.length)} تجهیز با موفقیت ${
        importMode === 'replace' ? 'جایگزین داده‌های فعلی شد' : 'به فهرست تجهیزات اضافه شد'
      }.`,
      warnings: errors.length > 0 ? errors : undefined,
    });
  };

  return (
    <div className="space-y-6">
      {/* Export & Dataset Presets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              خروجی گزارش و فایل الگوی اکسل (CSV)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              خروجی استاندارد با کدگذاری UTF-8 BOM سازگار با Microsoft Excel و نرم‌افزارهای CMMS
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => exportEquipmentsToCSV(equipments, true)}
              disabled={equipments.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>دانلود گزارش کامل تجهیزات و شاخص‌ها (CSV)</span>
            </button>

            <button
              type="button"
              onClick={() => downloadCSVTemplate(equipments)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>دانلود فایل نمونه خام (Template)</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>چاپ / ذخیره PDF</span>
            </button>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              تغییر مجموعه داده نمونه کارخانه
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              برای تست سناریوهای مختلف یا شروع با صفحه خالی از گزینه‌های زیر استفاده کنید
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onLoadPreset('drilling-rig')}
              className="px-3.5 py-2 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
            >
              دکل حفاری NDC 117 (۱۴ تجهیز در ۶ سیستم استاندارد)
            </button>
            <button
              type="button"
              onClick={() => onLoadPreset('automotive-parts')}
              className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              کارخانه قطعات خودرو و پرس‌کاری (۱۰ تجهیز)
            </button>
            <button
              type="button"
              onClick={() => onLoadPreset('food-packaging')}
              className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              کارخانه صنایع غذایی و بسته‌بندی (۵ تجهیز)
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors"
            >
              پاک‌کردن داده‌ها (کارخانه جدید)
            </button>
          </div>
        </section>
      </div>

      {/* Paste or Upload CSV/Excel */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              ورود مستقیم مشخصات تجهیزات از Excel یا فایل CSV
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              جدول تجهیزات را مستقیماً از Excel کپی و در کادر زیر Paste کنید یا فایل CSV را انتخاب نمایید
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  importMode === 'replace' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                جایگزینی کل تجهیزات
              </button>
              <button
                type="button"
                onClick={() => setImportMode('append')}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  importMode === 'append' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                افزودن به فهرست فعلی
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5" />
            <span>انتخاب فایل CSV از سیستم</span>
            <input type="file" accept=".csv,.txt,.tsv" onChange={handleFileChange} className="sr-only" />
          </label>

          <button
            type="button"
            onClick={() => setRawInput(SAMPLE_PASTE)}
            className="text-xs text-blue-700 hover:underline font-medium"
          >
            درج متن نمونه (فرمت Excel Tab-Separated)
          </button>
        </div>

        <textarea
          rows={6}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          dir="ltr"
          placeholder="Paste Excel cells or CSV rows here (must include header row with کد تجهیز / نام تجهیز or code / name)..."
          className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white text-left"
        />

        {feedback && (
          <div
            className={`p-3 rounded-md border text-xs flex items-start gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-medium">{feedback.message}</div>
              {feedback.warnings && (
                <ul className="mt-1 list-disc list-inside text-[11px] text-amber-800">
                  {feedback.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={!rawInput.trim()}
            onClick={() => processText(rawInput)}
            className="px-5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md transition-colors"
          >
            پردازش و ساخت داشبورد از داده‌های ورودی
          </button>
        </div>
      </section>

      {/* Standards Reference Table */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="mb-3">
          <h2 className="text-base font-semibold text-slate-900">
            مرجع فرمول‌ها و حدود استاندارد شاخص‌های نت (EN 15341 / SMRP / TPM)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            تمامی محاسبات داشبورد دقیقاً بر اساس روابط استاندارد زیر انجام می‌شوند
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 pr-3">شاخص</th>
                <th className="py-2.5 px-2">فرمول محاسباتی استاندارد</th>
                <th className="py-2.5 pl-3">حد مطلوب صنعتی (Benchmark)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                  دسترس‌پذیری عملیاتی (Ao)
                </td>
                <td className="py-2.5 px-2 text-slate-700">
                  (ساعات کار برنامه‌ریزی‌شده − مجموع ساعات توقف PM و اضطراری) ÷ ساعات برنامه‌ریزی‌شده × ۱۰۰
                </td>
                <td className="py-2.5 pl-3 tabular-nums text-emerald-700 font-medium whitespace-nowrap">
                  ≥ ۹۵٪ (خطوط پیوسته ≥ ۹۷٪)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                  MTBF (میانگین زمان بین خرابی‌ها)
                </td>
                <td className="py-2.5 px-2 text-slate-700">
                  ساعات کارکرد مفید (Scheduled − Corrective Downtime) ÷ تعداد خرابی‌های اضطراری
                </td>
                <td className="py-2.5 pl-3 text-slate-700 whitespace-nowrap">
                  بیشینه و دارای روند صعودی
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                  MTTR (میانگین زمان تا تعمیر)
                </td>
                <td className="py-2.5 px-2 text-slate-700">
                  مجموع ساعات توقف اضطراری ÷ تعداد خرابی‌های اضطراری
                </td>
                <td className="py-2.5 pl-3 tabular-nums text-emerald-700 font-medium whitespace-nowrap">
                  ≤ ۴ ساعت (بسته به پیچیدگی)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                  OEE (اثربخشی کلی تجهیزات)
                </td>
                <td className="py-2.5 px-2 text-slate-700">
                  دسترس‌پذیری (Availability) × نرخ عملکرد (Performance) × نرخ کیفیت (Quality)
                </td>
                <td className="py-2.5 pl-3 tabular-nums text-emerald-700 font-medium whitespace-nowrap">
                  ≥ ۸۵٪ (تراز جهانی TPM)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                  PM Compliance (انطباق نت پیشگیرانه)
                </td>
                <td className="py-2.5 px-2 text-slate-700">
                  تعداد سرویس‌های پیشگیرانه انجام‌شده به‌موقع ÷ کل سرویس‌های برنامه‌ریزی‌شده × ۱۰۰
                </td>
                <td className="py-2.5 pl-3 tabular-nums text-emerald-700 font-medium whitespace-nowrap">
                  ≥ ۹۰٪ (ایده‌آل ≥ ۹۵٪)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                  هزینه نت به ارزش جایگزینی (Cost / RAV)
                </td>
                <td className="py-2.5 px-2 text-slate-700">
                  هزینه تعمیرات و نگهداری ÷ ارزش جایگزینی دارایی (RAV) × ۱۰۰
                </td>
                <td className="py-2.5 pl-3 tabular-nums text-slate-700 whitespace-nowrap">
                  سالانه ۲٪ تا ۳.۵٪ (فصلی ~۰.۷٪)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
