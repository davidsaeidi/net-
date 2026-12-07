import { FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Cpu,
  Send,
  Wrench,
} from 'lucide-react';
import { EquipmentWithKPIs, MaintenanceLog, PlantKPIs } from '../types/maintenance';
import {
  AvalaiMode,
  AvalaiStatusResponse,
  fetchAvalaiStatus,
  requestAvalaiAnalysis,
} from '../utils/avalaiClient';
import { formatInt } from '../utils/kpiEngine';

interface AvalaiAnalystViewProps {
  plantTitle: string;
  periodLabel: string;
  plantKpis: PlantKPIs;
  equipments: EquipmentWithKPIs[];
  logs: MaintenanceLog[];
  initialFocusEquipmentId?: string | null;
}

interface AnalysisEntry {
  id: string;
  title: string;
  model: string;
  content: string;
  timestamp: string;
}

const PRESET_ACTIONS: Array<{ mode: AvalaiMode; label: string; description: string }> = [
  {
    mode: 'fleet',
    label: 'تحلیل جامع وضعیت دکل',
    description: 'ارزیابی کلان دسترس‌پذیری، گلوگاه‌ها و اقدامات فوری',
  },
  {
    mode: 'bad_actors',
    label: 'ریشه‌یابی Bad Actors',
    description: 'بررسی تجهیزات با بیشترین توقف اضطراری و افت MTBF',
  },
  {
    mode: 'pm_plan',
    label: 'بهینه‌سازی برنامه PM',
    description: 'اصلاح دوره‌های سرویس پیشگیرانه و پایش وضعیت (CBM)',
  },
  {
    mode: 'spare_parts',
    label: 'پیشنهاد قطعات یدکی بحرانی',
    description: 'اولویت‌بندی اقلام یدکی استراتژیک بر اساس سوابق خرابی',
  },
];

function FormattedAnalysisText({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-1.5 text-xs leading-7 text-slate-800">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1.5" />;

        if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
          const clean = line.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '');
          return (
            <h4 key={idx} className="text-sm font-bold text-slate-900 pt-2">
              {clean}
            </h4>
          );
        }

        if (line.startsWith('- ') || line.startsWith('* ')) {
          const clean = line.slice(2).replace(/\*\*/g, '');
          return (
            <div key={idx} className="flex items-start gap-2 pr-1">
              <span className="text-blue-700 font-bold select-none">•</span>
              <span>{clean}</span>
            </div>
          );
        }

        return <p key={idx}>{line.replace(/\*\*/g, '')}</p>;
      })}
    </div>
  );
}

export function AvalaiAnalystView({
  plantTitle,
  periodLabel,
  plantKpis,
  equipments,
  logs,
  initialFocusEquipmentId,
}: AvalaiAnalystViewProps) {
  const [status, setStatus] = useState<AvalaiStatusResponse | null>(null);
  const [statusError, setStatusError] = useState('');
  const [selectedModel, setSelectedModel] = useState('gpt-4o-mini');
  const [focusEquipmentId, setFocusEquipmentId] = useState<string>(
    initialFocusEquipmentId || ''
  );
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeModeLabel, setActiveModeLabel] = useState('');
  const [error, setError] = useState('');
  const [entries, setEntries] = useState<AnalysisEntry[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialFocusEquipmentId) {
      setFocusEquipmentId(initialFocusEquipmentId);
    }
  }, [initialFocusEquipmentId]);

  useEffect(() => {
    let active = true;
    fetchAvalaiStatus()
      .then((res) => {
        if (!active) return;
        setStatus(res);
        setSelectedModel(res.defaultModel);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setStatusError(
          err instanceof Error ? err.message : 'خطا در دریافت وضعیت سرویس AvalAI'
        );
      });
    return () => {
      active = false;
    };
  }, []);

  const executeAnalysis = async (mode: AvalaiMode, titleLabel: string, customQ?: string) => {
    if (equipments.length === 0) {
      setError('ابتدا حداقل یک تجهیز در داشبورد ثبت کنید تا داده برای تحلیل وجود داشته باشد.');
      return;
    }

    setLoading(true);
    setError('');
    setActiveModeLabel(titleLabel);

    const focusEquipment = focusEquipmentId
      ? equipments.find((e) => e.id === focusEquipmentId)
      : undefined;

    try {
      const result = await requestAvalaiAnalysis({
        mode: focusEquipment && mode === 'fleet' ? 'equipment' : mode,
        model: selectedModel,
        question: customQ,
        plantTitle,
        periodLabel,
        plantKpis,
        equipments,
        focusEquipment,
        logs,
      });

      const newEntry: AnalysisEntry = {
        id: `ans-${Date.now()}`,
        title: focusEquipment ? `${titleLabel} · ${focusEquipment.code}` : titleLabel,
        model: result.model,
        content: result.content,
        timestamp: new Date().toLocaleTimeString('fa-IR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setEntries((prev) => [newEntry, ...prev]);
      if (mode === 'custom') setQuestion('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در ارتباط با AvalAI');
    } finally {
      setLoading(false);
      setActiveModeLabel('');
    }
  };

  const handleAskSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    void executeAnalysis('custom', q.length > 60 ? q.slice(0, 58) + '…' : q, q);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard not available
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Model Configuration */}
      <section className="bg-white/95 border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-md bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                دستیار مهندسی تعمیرات و نگهداری متصل به AvalAI
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                تحلیل برخط داده‌های {plantTitle} ({formatInt(equipments.length)} تجهیز و{' '}
                {formatInt(logs.length)} گزارش تعمیر) از طریق API امن سمت سرور
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="avalai-model" className="text-slate-600 whitespace-nowrap">
                مدل AvalAI:
              </label>
              <select
                id="avalai-model"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="px-2.5 py-1.5 font-mono text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {(status?.models || ['gpt-4o-mini', 'gpt-4o', 'gemini-2.5-flash']).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={focusEquipmentId}
              onChange={(e) => setFocusEquipmentId(e.target.value)}
              aria-label="تجهیز کانونی برای تحلیل"
              className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 max-w-[230px]"
            >
              <option value="">دامنه تحلیل: کل دکل / کارخانه</option>
              {equipments.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.code} · {eq.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Missing Key Notice (Server-side secret required) */}
        {status && !status.configured && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-md flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1 leading-relaxed">
              <div className="font-bold">
                متغیر محیطی AVALAI_API_KEY هنوز روی سرور تنظیم نشده است
              </div>
              <p>
                برای برقراری ارتباط واقعی با سرویس AvalAI، کلید API خود را با نام{' '}
                <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">AVALAI_API_KEY</code>{' '}
                در بخش Secrets (یا Environment Variables در Vercel) ذخیره کنید و سپس سرور را مجدداً راه‌اندازی نمایید.
              </p>
            </div>
          </div>
        )}

        {statusError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
            {statusError}
          </div>
        )}

        {/* Quick Analysis Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 pt-1">
          {PRESET_ACTIONS.map((action) => (
            <button
              key={action.mode}
              type="button"
              disabled={loading || equipments.length === 0}
              onClick={() => void executeAnalysis(action.mode, action.label)}
              className="text-right p-3.5 border border-slate-200 rounded-md bg-slate-50/70 hover:bg-blue-50/60 hover:border-blue-300 disabled:opacity-50 transition-colors flex flex-col justify-between gap-1"
            >
              <span className="text-xs font-bold text-slate-900">{action.label}</span>
              <span className="text-[11px] text-slate-500 leading-relaxed">
                {action.description}
              </span>
            </button>
          ))}
        </div>

        {/* Custom Question Form */}
        <form onSubmit={handleAskSubmit} className="flex flex-col sm:flex-row gap-2 pt-1">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="پرسش مهندسی خود را درباره تجهیزات، ریشه خرابی یا برنامه PM بنویسید..."
            disabled={loading}
            className="flex-1 px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{loading ? 'در حال تحلیل...' : 'ارسال به AvalAI'}</span>
          </button>
        </form>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
            {error}
          </div>
        )}
      </section>

      {/* Loading Indicator */}
      {loading && (
        <div className="bg-white/95 border border-slate-200 rounded-lg p-6 flex items-center gap-3 text-xs text-slate-700">
          <Wrench className="w-4 h-4 text-blue-700 animate-spin shrink-0" />
          <span>
            در حال ارسال شاخص‌ها و مشخصات تجهیزات به مدل{' '}
            <span className="font-mono font-semibold">{selectedModel}</span> برای «
            {activeModeLabel}»...
          </span>
        </div>
      )}

      {/* Results Stream */}
      {entries.length === 0 && !loading ? (
        <section className="bg-white/95 border border-slate-200 rounded-lg p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800">
            آماده تحلیل مهندسی تجهیزات با AvalAI
          </p>
          <p className="text-xs text-slate-500 max-w-lg mx-auto leading-relaxed">
            یکی از تحلیل‌های آماده بالا را انتخاب کنید یا پرسش تخصصی خود را بنویسید تا بر اساس مقادیر واقعی Availability، MTBF، MTTR و سوابق توقفات گزارش تخصصی تولید شود.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <article
              key={entry.id}
              className="bg-white/95 border border-slate-200 rounded-lg overflow-hidden"
            >
              <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-900">{entry.title}</span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">{entry.model}</span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="tabular-nums text-[11px] text-slate-500">
                    {entry.timestamp}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy(entry.id, entry.content)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded transition-colors"
                >
                  {copiedId === entry.id ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>کپی شد</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>کپی گزارش</span>
                    </>
                  )}
                </button>
              </div>
              <div className="p-5">
                <FormattedAnalysisText text={entry.content} />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
