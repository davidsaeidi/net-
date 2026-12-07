const DEFAULT_AVALAI_BASE_URL = 'https://api.avalai.ir/v1';
const DEFAULT_AVALAI_MODEL = 'gpt-4o-mini';

export const CURATED_AVALAI_MODELS = [
  'gpt-4o-mini',
  'gpt-4o',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'claude-3-5-sonnet-20241022',
  'deepseek-chat',
];

export type AnalysisMode =
  | 'fleet'
  | 'pm_plan'
  | 'bad_actors'
  | 'spare_parts'
  | 'equipment'
  | 'custom';

export interface EquipmentSummaryInput {
  code: string;
  name: string;
  unit: string;
  criticality: string;
  manufacturer: string;
  model: string;
  powerSpec: string;
  status: string;
  availability: number;
  oee: number;
  mtbf: number;
  mttr: number;
  unplannedFailures: number;
  correctiveDowntimeHours: number;
  pmCompliance: number;
  maintenanceCostM: number;
}

export interface LogSummaryInput {
  date: string;
  equipmentCode: string;
  type: string;
  category: string;
  downtimeHours: number;
  costM: number;
  description: string;
}

export interface AnalyzePayload {
  mode: AnalysisMode;
  model?: string;
  question?: string;
  plantTitle?: string;
  periodLabel?: string;
  plantKpis?: {
    totalEquipments: number;
    availability: number;
    oee: number;
    mtbf: number;
    mttr: number;
    pmCompliance: number;
    plannedMaintenanceRatio: number;
    totalCorrectiveDowntime: number;
    totalFailures: number;
    totalMaintenanceCostM: number;
    costToRavPercent: number;
  };
  equipments?: EquipmentSummaryInput[];
  focusEquipment?: EquipmentSummaryInput;
  recentLogs?: LogSummaryInput[];
}

export function getSafeAvalaiBaseUrl(): string {
  const raw = (process.env.AVALAI_BASE_URL || DEFAULT_AVALAI_BASE_URL).trim();
  try {
    const parsed = new URL(raw);
    const hostname = parsed.hostname.toLowerCase();
    const isAllowedHost = hostname === 'api.avalai.ir' || hostname.endsWith('.avalai.ir');
    if (parsed.protocol === 'https:' && isAllowedHost) {
      return parsed.toString().replace(/\/+$/, '');
    }
  } catch {
    // Fallback to default URL if env var is malformed
  }
  return DEFAULT_AVALAI_BASE_URL;
}

export function getAvalaiApiKey(): string {
  return (process.env.AVALAI_API_KEY || '').trim();
}

export function getDefaultModel(): string {
  const envModel = (process.env.AVALAI_MODEL || '').trim();
  if (envModel && /^[a-zA-Z0-9._:/-]{2,80}$/.test(envModel)) {
    return envModel;
  }
  return DEFAULT_AVALAI_MODEL;
}

let cachedModels: { fetchedAt: number; models: string[] } | null = null;

export async function getAvalaiStatus(): Promise<{
  configured: boolean;
  defaultModel: string;
  models: string[];
}> {
  const apiKey = getAvalaiApiKey();
  const defaultModel = getDefaultModel();

  if (!apiKey) {
    return {
      configured: false,
      defaultModel,
      models: CURATED_AVALAI_MODELS,
    };
  }

  const now = Date.now();
  if (cachedModels && now - cachedModels.fetchedAt < 5 * 60 * 1000) {
    return {
      configured: true,
      defaultModel,
      models: cachedModels.models,
    };
  }

  try {
    const baseUrl = getSafeAvalaiBaseUrl();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(`${baseUrl}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (response.ok) {
      const json = (await response.json()) as { data?: Array<{ id?: string }> };
      const remoteIds = (json.data || [])
        .map((m) => (typeof m.id === 'string' ? m.id.trim() : ''))
        .filter((id) => id.length > 0 && /^[a-zA-Z0-9._:/-]{2,80}$/.test(id));

      if (remoteIds.length > 0) {
        const merged = Array.from(new Set([defaultModel, ...CURATED_AVALAI_MODELS, ...remoteIds])).slice(
          0,
          40
        );
        cachedModels = { fetchedAt: now, models: merged };
        return {
          configured: true,
          defaultModel,
          models: merged,
        };
      }
    }
  } catch {
    // Fallback quietly to curated model list if discovery times out
  }

  return {
    configured: true,
    defaultModel,
    models: Array.from(new Set([defaultModel, ...CURATED_AVALAI_MODELS])),
  };
}

function sanitizeText(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function safeNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? Number(n.toFixed(2)) : fallback;
}

export function validateAnalyzePayload(raw: unknown): {
  ok: true;
  data: AnalyzePayload;
} | {
  ok: false;
  error: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'بدنه درخواست نامعتبر است.' };
  }

  const obj = raw as Record<string, unknown>;
  const allowedModes: AnalysisMode[] = [
    'fleet',
    'pm_plan',
    'bad_actors',
    'spare_parts',
    'equipment',
    'custom',
  ];
  const mode: AnalysisMode = allowedModes.includes(obj.mode as AnalysisMode)
    ? (obj.mode as AnalysisMode)
    : 'fleet';

  const rawModel = typeof obj.model === 'string' ? obj.model.trim() : '';
  const model =
    rawModel && /^[a-zA-Z0-9._:/-]{2,80}$/.test(rawModel) ? rawModel : getDefaultModel();

  const question = sanitizeText(obj.question, 4000);
  if (mode === 'custom' && !question) {
    return { ok: false, error: 'لطفاً پرسش یا موضوع تحلیل را وارد کنید.' };
  }

  const equipmentsRaw = Array.isArray(obj.equipments) ? obj.equipments.slice(0, 60) : [];
  const equipments: EquipmentSummaryInput[] = equipmentsRaw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((e) => ({
      code: sanitizeText(e.code, 40),
      name: sanitizeText(e.name, 140),
      unit: sanitizeText(e.unit, 100),
      criticality: sanitizeText(e.criticality, 4),
      manufacturer: sanitizeText(e.manufacturer, 80),
      model: sanitizeText(e.model, 80),
      powerSpec: sanitizeText(e.powerSpec, 80),
      status: sanitizeText(e.status, 24),
      availability: safeNum(e.availability),
      oee: safeNum(e.oee),
      mtbf: safeNum(e.mtbf),
      mttr: safeNum(e.mttr),
      unplannedFailures: safeNum(e.unplannedFailures),
      correctiveDowntimeHours: safeNum(e.correctiveDowntimeHours),
      pmCompliance: safeNum(e.pmCompliance),
      maintenanceCostM: safeNum(e.maintenanceCostM),
    }));

  const logsRaw = Array.isArray(obj.recentLogs) ? obj.recentLogs.slice(0, 40) : [];
  const recentLogs: LogSummaryInput[] = logsRaw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((l) => ({
      date: sanitizeText(l.date, 24),
      equipmentCode: sanitizeText(l.equipmentCode, 40),
      type: sanitizeText(l.type, 10),
      category: sanitizeText(l.category, 60),
      downtimeHours: safeNum(l.downtimeHours),
      costM: safeNum(l.costM),
      description: sanitizeText(l.description, 320),
    }));

  let focusEquipment: EquipmentSummaryInput | undefined;
  if (obj.focusEquipment && typeof obj.focusEquipment === 'object') {
    const f = obj.focusEquipment as Record<string, unknown>;
    focusEquipment = {
      code: sanitizeText(f.code, 40),
      name: sanitizeText(f.name, 140),
      unit: sanitizeText(f.unit, 100),
      criticality: sanitizeText(f.criticality, 4),
      manufacturer: sanitizeText(f.manufacturer, 80),
      model: sanitizeText(f.model, 80),
      powerSpec: sanitizeText(f.powerSpec, 80),
      status: sanitizeText(f.status, 24),
      availability: safeNum(f.availability),
      oee: safeNum(f.oee),
      mtbf: safeNum(f.mtbf),
      mttr: safeNum(f.mttr),
      unplannedFailures: safeNum(f.unplannedFailures),
      correctiveDowntimeHours: safeNum(f.correctiveDowntimeHours),
      pmCompliance: safeNum(f.pmCompliance),
      maintenanceCostM: safeNum(f.maintenanceCostM),
    };
  }

  const rawKpis =
    obj.plantKpis && typeof obj.plantKpis === 'object'
      ? (obj.plantKpis as Record<string, unknown>)
      : null;

  return {
    ok: true,
    data: {
      mode,
      model,
      question,
      plantTitle: sanitizeText(obj.plantTitle, 140) || 'دکل / واحد صنعتی',
      periodLabel: sanitizeText(obj.periodLabel, 140) || 'دوره پایش جاری',
      plantKpis: rawKpis
        ? {
            totalEquipments: safeNum(rawKpis.totalEquipments),
            availability: safeNum(rawKpis.availability),
            oee: safeNum(rawKpis.oee),
            mtbf: safeNum(rawKpis.mtbf),
            mttr: safeNum(rawKpis.mttr),
            pmCompliance: safeNum(rawKpis.pmCompliance),
            plannedMaintenanceRatio: safeNum(rawKpis.plannedMaintenanceRatio),
            totalCorrectiveDowntime: safeNum(rawKpis.totalCorrectiveDowntime),
            totalFailures: safeNum(rawKpis.totalFailures),
            totalMaintenanceCostM: safeNum(rawKpis.totalMaintenanceCostM),
            costToRavPercent: safeNum(rawKpis.costToRavPercent),
          }
        : undefined,
      equipments,
      focusEquipment,
      recentLogs,
    },
  };
}

function buildPrompt(payload: AnalyzePayload): { system: string; user: string } {
  const system = [
    'شما یک مهندس ارشد قابلیت اطمینان، تعمیرات و نگهداری (Reliability & Maintenance Engineering / RCM / TPM) متخصص در دکل‌های حفاری نفت و گاز (استانداردهای API، IADC، EN 15341 و SMRP) و تجهیزات صنعتی هستید.',
    'پاسخ‌های شما باید کاملاً فنی، دقیق، مستند به اعداد واقعی داده‌های ارسال‌شده و به زبان فارسی روان و مهندسی باشد.',
    'از کلی‌گویی پرهیز کنید؛ برای هر توصیه دقیقاً به کد تجهیز، سیستم مربوطه، شاخص عددی فعلی (Availability، MTBF، MTTR، OEE، PM Compliance) و اقدام عملی مشخص اشاره کنید.',
    'ساختار پاسخ را با عناوین کوتاه و بولت‌های خوانا تنظیم کنید.',
  ].join('\n');

  const modeDirective: Record<AnalysisMode, string> = {
    fleet:
      'تحلیل جامع وضعیت قابلیت اطمینان و نت کل دکل/کارخانه ارائه بده: (۱) ارزیابی شاخص‌های کلان در برابر حدود استاندارد، (۲) شناسایی گلوگاه‌ها و تجهیزات پرریسک، (۳) ۳ تا ۵ اقدام اصلاحی اولویت‌دار.',
    pm_plan:
      'بر اساس داده‌های خرابی، MTBF و انطباق PM فعلی، برنامه بهینه‌سازی نت پیشگیرانه (PM) و پایش وضعیت (CBM) را برای سیستم‌های دکل پیشنهاد بده.',
    bad_actors:
      'تحلیل ریشه‌ای تجهیزات دارای بیشترین توقف اضطراری (Bad Actors) را انجام بده و راهکارهای مهندسی برای افزایش MTBF و کاهش MTTR آن‌ها ارائه کن.',
    spare_parts:
      'با توجه به مشخصات سازنده/مدل تجهیزات، سوابق خرابی و رده بحرانیت A/B/C، فهرست اولویت‌بندی‌شده قطعات یدکی حیاتی و استراتژیک مورد نیاز انبار سایت را پیشنهاد بده.',
    equipment:
      'وضعیت مهندسی، ریسک‌های خرابی، تحلیل MTBF/MTTR و چک‌لیست بازرسی و PM پیشنهادی برای تجهیز انتخاب‌شده را تدوین کن.',
    custom: payload.question || 'وضعیت تجهیزات و شاخص‌های نت را تحلیل کن.',
  };

  const contextJson = JSON.stringify(
    {
      site: payload.plantTitle,
      period: payload.periodLabel,
      overallKPIs: payload.plantKpis,
      focusEquipment: payload.focusEquipment,
      equipments: payload.equipments,
      recentMaintenanceLogs: payload.recentLogs,
    },
    null,
    2
  );

  const user = [
    `دستور تحلیل: ${modeDirective[payload.mode]}`,
    payload.mode !== 'custom' && payload.question ? `توضیح تکمیلی کاربر: ${payload.question}` : '',
    '',
    'داده‌های واقعی تجهیزات و شاخص‌های محاسبه‌شده:',
    contextJson,
  ]
    .filter(Boolean)
    .join('\n');

  return { system, user };
}

export async function runAvalaiAnalysis(rawPayload: unknown): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  const apiKey = getAvalaiApiKey();
  if (!apiKey) {
    return {
      status: 503,
      body: {
        error:
          'کلید دسترسی AvalAI روی سرور تنظیم نشده است. لطفاً متغیر محیطی AVALAI_API_KEY را در تنظیمات Secrets یا Environment Variables ثبت کنید.',
        code: 'AVALAI_KEY_MISSING',
      },
    };
  }

  const validation = validateAnalyzePayload(rawPayload);
  if (!validation.ok) {
    return {
      status: 400,
      body: { error: validation.error },
    };
  }

  const payload = validation.data;
  const { system, user } = buildPrompt(payload);
  const baseUrl = getSafeAvalaiBaseUrl();
  const model = payload.model || getDefaultModel();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000);

    const upstreamRes = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        temperature: 0.3,
        max_tokens: 1800,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const rawText = await upstreamRes.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      // Non-JSON response
    }

    if (!upstreamRes.ok) {
      const upstreamError =
        (parsed.error as { message?: string } | undefined)?.message ||
        `خطا از سمت سرویس AvalAI (کد ${upstreamRes.status})`;
      return {
        status: upstreamRes.status >= 400 && upstreamRes.status < 500 ? upstreamRes.status : 502,
        body: { error: upstreamError },
      };
    }

    const choices = parsed.choices as
      | Array<{ message?: { content?: string } }>
      | undefined;
    const content = choices?.[0]?.message?.content?.trim();

    if (!content) {
      return {
        status: 502,
        body: { error: 'پاسخ معتبری از مدل AvalAI دریافت نشد.' },
      };
    }

    return {
      status: 200,
      body: {
        model: (typeof parsed.model === 'string' && parsed.model) || model,
        content,
        usage: parsed.usage || null,
      },
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      status: 504,
      body: {
        error: isAbort
          ? 'زمان پاسخ‌گویی AvalAI به پایان رسید. لطفاً مدل سریع‌تری انتخاب کنید یا دوباره تلاش کنید.'
          : 'ارتباط با سرور AvalAI برقرار نشد.',
      },
    };
  }
}
