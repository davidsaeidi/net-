import { EquipmentWithKPIs, MaintenanceLog, PlantKPIs } from '../types/maintenance';

export type AvalaiMode =
  | 'fleet'
  | 'pm_plan'
  | 'bad_actors'
  | 'spare_parts'
  | 'equipment'
  | 'custom';

export interface AvalaiStatusResponse {
  configured: boolean;
  defaultModel: string;
  models: string[];
}

export interface AvalaiAnalyzeResponse {
  model: string;
  content: string;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  } | null;
}

export async function fetchAvalaiStatus(): Promise<AvalaiStatusResponse> {
  const res = await fetch('/api/avalai/status');
  if (!res.ok) {
    throw new Error('امکان بررسی وضعیت اتصال AvalAI وجود ندارد.');
  }
  return (await res.json()) as AvalaiStatusResponse;
}

function serializeEquipment(eq: EquipmentWithKPIs) {
  return {
    code: eq.code,
    name: eq.name,
    unit: eq.unit,
    criticality: eq.criticality,
    manufacturer: eq.manufacturer,
    model: eq.model,
    powerSpec: eq.powerSpec,
    status: eq.status,
    availability: Number(eq.kpis.availability.toFixed(1)),
    oee: Number(eq.kpis.oee.toFixed(1)),
    mtbf: Number(eq.kpis.mtbf.toFixed(1)),
    mttr: Number(eq.kpis.mttr.toFixed(1)),
    unplannedFailures: eq.unplannedFailures,
    correctiveDowntimeHours: eq.correctiveDowntimeHours,
    pmCompliance: Number(eq.kpis.pmCompliance.toFixed(1)),
    maintenanceCostM: eq.maintenanceCostM,
  };
}

export async function requestAvalaiAnalysis(params: {
  mode: AvalaiMode;
  model?: string;
  question?: string;
  plantTitle: string;
  periodLabel: string;
  plantKpis: PlantKPIs;
  equipments: EquipmentWithKPIs[];
  focusEquipment?: EquipmentWithKPIs;
  logs: MaintenanceLog[];
}): Promise<AvalaiAnalyzeResponse> {
  const body = {
    mode: params.mode,
    model: params.model,
    question: params.question,
    plantTitle: params.plantTitle,
    periodLabel: params.periodLabel,
    plantKpis: {
      totalEquipments: params.plantKpis.totalEquipments,
      availability: Number(params.plantKpis.availability.toFixed(2)),
      oee: Number(params.plantKpis.oee.toFixed(2)),
      mtbf: Number(params.plantKpis.mtbf.toFixed(1)),
      mttr: Number(params.plantKpis.mttr.toFixed(2)),
      pmCompliance: Number(params.plantKpis.pmCompliance.toFixed(1)),
      plannedMaintenanceRatio: Number(params.plantKpis.plannedMaintenanceRatio.toFixed(1)),
      totalCorrectiveDowntime: params.plantKpis.totalCorrectiveDowntime,
      totalFailures: params.plantKpis.totalFailures,
      totalMaintenanceCostM: params.plantKpis.totalMaintenanceCostM,
      costToRavPercent: Number(params.plantKpis.costToRavPercent.toFixed(2)),
    },
    equipments: params.equipments.slice(0, 60).map(serializeEquipment),
    focusEquipment: params.focusEquipment
      ? serializeEquipment(params.focusEquipment)
      : undefined,
    recentLogs: params.logs.slice(0, 25).map((l) => ({
      date: l.date,
      equipmentCode: l.equipmentCode,
      type: l.type,
      category: l.category,
      downtimeHours: l.downtimeHours,
      costM: l.costM,
      description: l.description,
    })),
  };

  const res = await fetch('/api/avalai/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    model?: string;
    content?: string;
    usage?: AvalaiAnalyzeResponse['usage'];
  };

  if (!res.ok || !data.content) {
    throw new Error(data.error || 'دریافت تحلیل از AvalAI ناموفق بود.');
  }

  return {
    model: data.model || params.model || 'avalai',
    content: data.content,
    usage: data.usage ?? null,
  };
}
