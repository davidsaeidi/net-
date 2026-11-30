import {
  Equipment,
  EquipmentKPIs,
  EquipmentWithKPIs,
  MaintenanceLog,
  PlantKPIs,
  UnitKPIs,
  CriticalityLevel,
  EquipmentStatus,
} from '../types/maintenance';

export function calculateEquipmentKPIs(eq: Equipment): EquipmentKPIs {
  const scheduled = Math.max(eq.scheduledHours, 1);
  const correctiveDown = Math.max(0, eq.correctiveDowntimeHours);
  const plannedDown = Math.max(0, eq.plannedPmDowntimeHours);
  const totalDowntimeHours = correctiveDown + plannedDown;
  const uptimeHours = Math.max(0, scheduled - totalDowntimeHours);
  const operationalUptime = Math.max(0, scheduled - correctiveDown);

  // Operational Availability: (Scheduled - Total Downtime) / Scheduled
  const availability = Math.min(100, Math.max(0, (uptimeHours / scheduled) * 100));

  // MTBF & MTTR based on unplanned failures
  const failures = Math.max(0, eq.unplannedFailures);
  const mtbf = failures > 0 ? operationalUptime / failures : operationalUptime;
  const mttr = failures > 0 ? correctiveDown / failures : 0;

  // Inherent Availability: MTBF / (MTBF + MTTR)
  const inherentAvailability =
    mtbf + mttr > 0 ? Math.min(100, (mtbf / (mtbf + mttr)) * 100) : 100;

  // Failure Rate λ per 1000 hours
  const failureRatePer1000h = operationalUptime > 0 ? (failures / operationalUptime) * 1000 : 0;

  // OEE = Availability * Performance * Quality
  const perf = Math.min(100, Math.max(0, eq.performanceRate)) / 100;
  const qual = Math.min(100, Math.max(0, eq.qualityRate)) / 100;
  const oee = Math.min(100, (availability / 100) * perf * qual * 100);

  // PM Compliance
  const pmCompliance =
    eq.pmScheduledCount > 0
      ? Math.min(100, (eq.pmCompletedOnTimeCount / eq.pmScheduledCount) * 100)
      : 100;

  // Planned vs Total Maintenance Work Hours
  const totalMaintHours = eq.pmTotalHours + eq.cmTotalHours;
  const plannedRatio = totalMaintHours > 0 ? (eq.pmTotalHours / totalMaintHours) * 100 : 100;

  // Maintenance Cost / RAV %
  const costToRavPercent =
    eq.replacementValueM > 0 ? (eq.maintenanceCostM / eq.replacementValueM) * 100 : 0;

  let healthScore: 'healthy' | 'attention' | 'critical' = 'healthy';
  if (
    eq.status === 'critical' ||
    availability < 88 ||
    (eq.criticality === 'A' && availability < 92) ||
    pmCompliance < 75
  ) {
    healthScore = 'critical';
  } else if (
    eq.status === 'warning' ||
    eq.status === 'maintenance' ||
    availability < 94 ||
    pmCompliance < 88 ||
    mttr > 6
  ) {
    healthScore = 'attention';
  }

  return {
    uptimeHours,
    totalDowntimeHours,
    availability,
    inherentAvailability,
    mtbf,
    mttr,
    failureRatePer1000h,
    oee,
    pmCompliance,
    plannedRatio,
    costToRavPercent,
    healthScore,
  };
}

export function attachEquipmentKPIs(equipments: Equipment[]): EquipmentWithKPIs[] {
  return equipments.map((eq) => ({
    ...eq,
    kpis: calculateEquipmentKPIs(eq),
  }));
}

export function calculatePlantKPIs(
  equipments: Equipment[],
  logs: MaintenanceLog[]
): PlantKPIs {
  if (equipments.length === 0) {
    return {
      totalEquipments: 0,
      criticalCount: 0,
      warningCount: 0,
      operationalCount: 0,
      totalScheduledHours: 0,
      totalUptimeHours: 0,
      totalCorrectiveDowntime: 0,
      totalPlannedDowntime: 0,
      totalFailures: 0,
      availability: 0,
      mtbf: 0,
      mttr: 0,
      oee: 0,
      pmCompliance: 0,
      plannedMaintenanceRatio: 0,
      totalMaintenanceCostM: 0,
      totalRavM: 0,
      costToRavPercent: 0,
      unitBreakdown: [],
      paretoDowntime: [],
      failureCategoryBreakdown: [],
    };
  }

  const enriched = attachEquipmentKPIs(equipments);

  let totalScheduledHours = 0;
  let totalUptimeHours = 0;
  let totalCorrectiveDowntime = 0;
  let totalPlannedDowntime = 0;
  let totalFailures = 0;
  let totalPmScheduled = 0;
  let totalPmCompleted = 0;
  let totalPmWorkHours = 0;
  let totalCmWorkHours = 0;
  let totalMaintenanceCostM = 0;
  let totalRavM = 0;
  let weightedPerf = 0;
  let weightedQual = 0;

  let criticalCount = 0;
  let warningCount = 0;
  let operationalCount = 0;

  const unitMap = new Map<string, EquipmentWithKPIs[]>();

  for (const eq of enriched) {
    totalScheduledHours += eq.scheduledHours;
    totalUptimeHours += eq.kpis.uptimeHours;
    totalCorrectiveDowntime += eq.correctiveDowntimeHours;
    totalPlannedDowntime += eq.plannedPmDowntimeHours;
    totalFailures += eq.unplannedFailures;
    totalPmScheduled += eq.pmScheduledCount;
    totalPmCompleted += eq.pmCompletedOnTimeCount;
    totalPmWorkHours += eq.pmTotalHours;
    totalCmWorkHours += eq.cmTotalHours;
    totalMaintenanceCostM += eq.maintenanceCostM;
    totalRavM += eq.replacementValueM;
    weightedPerf += eq.performanceRate * eq.scheduledHours;
    weightedQual += eq.qualityRate * eq.scheduledHours;

    if (eq.status === 'critical') criticalCount++;
    else if (eq.status === 'warning' || eq.status === 'maintenance') warningCount++;
    else operationalCount++;

    const list = unitMap.get(eq.unit) ?? [];
    list.push(eq);
    unitMap.set(eq.unit, list);
  }

  const availability =
    totalScheduledHours > 0 ? (totalUptimeHours / totalScheduledHours) * 100 : 0;

  const totalOperationalUptime = Math.max(0, totalScheduledHours - totalCorrectiveDowntime);
  const mtbf = totalFailures > 0 ? totalOperationalUptime / totalFailures : totalOperationalUptime;
  const mttr = totalFailures > 0 ? totalCorrectiveDowntime / totalFailures : 0;

  const avgPerf = totalScheduledHours > 0 ? weightedPerf / totalScheduledHours : 0;
  const avgQual = totalScheduledHours > 0 ? weightedQual / totalScheduledHours : 0;
  const oee = (availability / 100) * (avgPerf / 100) * (avgQual / 100) * 100;

  const pmCompliance =
    totalPmScheduled > 0 ? Math.min(100, (totalPmCompleted / totalPmScheduled) * 100) : 100;

  const totalMaintWork = totalPmWorkHours + totalCmWorkHours;
  const plannedMaintenanceRatio =
    totalMaintWork > 0 ? (totalPmWorkHours / totalMaintWork) * 100 : 100;

  const costToRavPercent = totalRavM > 0 ? (totalMaintenanceCostM / totalRavM) * 100 : 0;

  const unitBreakdown: UnitKPIs[] = Array.from(unitMap.entries()).map(([unit, items]) => {
    const uSched = items.reduce((s, i) => s + i.scheduledHours, 0);
    const uUp = items.reduce((s, i) => s + i.kpis.uptimeHours, 0);
    const uCorr = items.reduce((s, i) => s + i.correctiveDowntimeHours, 0);
    const uPlan = items.reduce((s, i) => s + i.plannedPmDowntimeHours, 0);
    const uFail = items.reduce((s, i) => s + i.unplannedFailures, 0);
    const uPmSched = items.reduce((s, i) => s + i.pmScheduledCount, 0);
    const uPmComp = items.reduce((s, i) => s + i.pmCompletedOnTimeCount, 0);
    const uCost = items.reduce((s, i) => s + i.maintenanceCostM, 0);
    const uPerf =
      uSched > 0 ? items.reduce((s, i) => s + i.performanceRate * i.scheduledHours, 0) / uSched : 0;
    const uQual =
      uSched > 0 ? items.reduce((s, i) => s + i.qualityRate * i.scheduledHours, 0) / uSched : 0;

    const uAvail = uSched > 0 ? (uUp / uSched) * 100 : 0;
    const uOpUp = Math.max(0, uSched - uCorr);
    return {
      unit,
      equipmentCount: items.length,
      totalScheduledHours: uSched,
      totalDowntimeHours: uCorr + uPlan,
      totalFailures: uFail,
      availability: uAvail,
      mtbf: uFail > 0 ? uOpUp / uFail : uOpUp,
      mttr: uFail > 0 ? uCorr / uFail : 0,
      oee: (uAvail / 100) * (uPerf / 100) * (uQual / 100) * 100,
      pmCompliance: uPmSched > 0 ? Math.min(100, (uPmComp / uPmSched) * 100) : 100,
      totalCostM: uCost,
    };
  });

  // Pareto Downtime (Corrective + Total Downtime sorted descending)
  const sortedForPareto = [...enriched].sort(
    (a, b) => b.correctiveDowntimeHours - a.correctiveDowntimeHours
  );
  const sumCorrective = sortedForPareto.reduce((s, e) => s + e.correctiveDowntimeHours, 0);
  let running = 0;
  const paretoDowntime = sortedForPareto.slice(0, 8).map((eq) => {
    running += eq.correctiveDowntimeHours;
    return {
      id: eq.id,
      code: eq.code,
      name: eq.name,
      unit: eq.unit,
      criticality: eq.criticality,
      downtimeHours: eq.correctiveDowntimeHours,
      failures: eq.unplannedFailures,
      cumulativePercent: sumCorrective > 0 ? (running / sumCorrective) * 100 : 0,
    };
  });

  // Failure Category breakdown from logs (only CM/EM)
  const equipmentIds = new Set(equipments.map((e) => e.id));
  const catMap = new Map<string, { count: number; downtimeHours: number }>();
  for (const log of logs) {
    if (!equipmentIds.has(log.equipmentId)) continue;
    if (log.type === 'PM') continue;
    const prev = catMap.get(log.category) ?? { count: 0, downtimeHours: 0 };
    catMap.set(log.category, {
      count: prev.count + 1,
      downtimeHours: prev.downtimeHours + log.downtimeHours,
    });
  }
  const failureCategoryBreakdown = Array.from(catMap.entries())
    .map(([category, val]) => ({ category, ...val }))
    .sort((a, b) => b.downtimeHours - a.downtimeHours);

  return {
    totalEquipments: equipments.length,
    criticalCount,
    warningCount,
    operationalCount,
    totalScheduledHours,
    totalUptimeHours,
    totalCorrectiveDowntime,
    totalPlannedDowntime,
    totalFailures,
    availability,
    mtbf,
    mttr,
    oee,
    pmCompliance,
    plannedMaintenanceRatio,
    totalMaintenanceCostM,
    totalRavM,
    costToRavPercent,
    unitBreakdown,
    paretoDowntime,
    failureCategoryBreakdown,
  };
}

export function formatNumber(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatInt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString('fa-IR');
}

export function getStatusLabel(status: EquipmentStatus): string {
  switch (status) {
    case 'operational':
      return 'عملیاتی';
    case 'warning':
      return 'نیازمند پایش';
    case 'maintenance':
      return 'در حال تعمیر';
    case 'critical':
      return 'وضعیت بحرانی';
  }
}

export function getCriticalityLabel(level: CriticalityLevel): string {
  switch (level) {
    case 'A':
      return 'بحرانیت A (حیاتی)';
    case 'B':
      return 'بحرانیت B (مهم)';
    case 'C':
      return 'بحرانیت C (عمومی)';
  }
}

const CSV_HEADERS = [
  'کد تجهیز',
  'نام تجهیز',
  'واحد تولیدی',
  'بحرانیت',
  'سازنده',
  'مدل',
  'مشخصه فنی',
  'سال نصب',
  'ارزش جایگزینی (میلیون تومان)',
  'وضعیت',
  'ساعت برنامه‌ریزی‌شده',
  'تعداد خرابی اضطراری',
  'ساعت توقف اضطراری',
  'ساعت توقف PM',
  'تعداد PM برنامه‌ریزی‌شده',
  'تعداد PM انجام‌شده به‌موقع',
  'نفرساعت PM',
  'نفرساعت CM',
  'نرخ عملکرد (%)',
  'نرخ کیفیت (%)',
  'هزینه تعمیرات (میلیون تومان)',
];

export function exportEquipmentsToCSV(equipments: Equipment[], includeKPIs = true): void {
  const enriched = attachEquipmentKPIs(equipments);
  const headers = includeKPIs
    ? [
        ...CSV_HEADERS,
        'دسترس‌پذیری (%)',
        'MTBF (ساعت)',
        'MTTR (ساعت)',
        'OEE (%)',
        'انطباق PM (%)',
      ]
    : CSV_HEADERS;

  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows = enriched.map((eq) => {
    const base = [
      eq.code,
      eq.name,
      eq.unit,
      eq.criticality,
      eq.manufacturer,
      eq.model,
      eq.powerSpec,
      eq.installYear,
      eq.replacementValueM,
      eq.status,
      eq.scheduledHours,
      eq.unplannedFailures,
      eq.correctiveDowntimeHours,
      eq.plannedPmDowntimeHours,
      eq.pmScheduledCount,
      eq.pmCompletedOnTimeCount,
      eq.pmTotalHours,
      eq.cmTotalHours,
      eq.performanceRate,
      eq.qualityRate,
      eq.maintenanceCostM,
    ];
    if (includeKPIs) {
      base.push(
        Number(eq.kpis.availability.toFixed(2)),
        Number(eq.kpis.mtbf.toFixed(1)),
        Number(eq.kpis.mttr.toFixed(2)),
        Number(eq.kpis.oee.toFixed(2)),
        Number(eq.kpis.pmCompliance.toFixed(1))
      );
    }
    return base.map(escape).join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(escape).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = includeKPIs ? 'factory-maintenance-kpi-report.csv' : 'equipment-template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadCSVTemplate(sampleEquipments: Equipment[]): void {
  exportEquipmentsToCSV(sampleEquipments.slice(0, 3), false);
}

function splitCSVLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumeric(val: string | undefined, fallback = 0): number {
  if (!val) return fallback;
  // Convert Persian/Arabic numerals to ASCII
  const normalized = val
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/,/g, '')
    .replace(/%/g, '')
    .trim();
  const num = Number(normalized);
  return Number.isFinite(num) ? num : fallback;
}

export interface ParsedImportResult {
  equipments: Equipment[];
  errors: string[];
}

export function parseCSVOrTSVToEquipments(rawText: string): ParsedImportResult {
  const clean = rawText.replace(/^\uFEFF/, '').trim();
  if (!clean) {
    return { equipments: [], errors: ['متن ورودی خالی است.'] };
  }

  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      equipments: [],
      errors: ['حداقل یک سطر عنوان (Header) و یک سطر داده مورد نیاز است.'],
    };
  }

  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const headers = splitCSVLine(lines[0], delimiter).map((h) => h.toLowerCase().trim());

  const findIdx = (patterns: string[]) =>
    headers.findIndex((h) => patterns.some((p) => h.includes(p.toLowerCase())));

  const idxCode = findIdx(['کد', 'code', 'tag', 'asset']);
  const idxName = findIdx(['نام', 'name', 'title', 'تجهیز']);
  const idxUnit = findIdx(['واحد', 'خط', 'unit', 'line', 'department']);
  const idxCrit = findIdx(['بحرانیت', 'criticality', 'crit']);
  const idxMfg = findIdx(['سازنده', 'manufacturer', 'brand']);
  const idxModel = findIdx(['مدل', 'model']);
  const idxSpec = findIdx(['مشخصه', 'قدرت', 'ظرفیت', 'spec', 'power']);
  const idxYear = findIdx(['سال', 'year']);
  const idxRav = findIdx(['جایگزینی', 'ارزش', 'rav', 'value']);
  const idxStatus = findIdx(['وضعیت', 'status']);
  const idxSched = findIdx(['برنامه‌ریزی', 'برنامه', 'کارکرد', 'scheduled', 'operating']);
  const idxFail = findIdx(['تعداد خرابی', 'خرابی', 'failure', 'breakdown']);
  const idxCorrDown = findIdx(['توقف اضطراری', 'توقف تعمیر', 'downtime', 'corrective']);
  const idxPlanDown = findIdx(['توقف pm', 'توقف پیشگیرانه', 'planned_down']);
  const idxPmSched = findIdx(['pm برنامه‌ریزی', 'pm_scheduled', 'برنامه pm']);
  const idxPmComp = findIdx(['pm انجام', 'pm_completed', 'انجام pm']);
  const idxPmHrs = findIdx(['نفرساعت pm', 'pm_hours']);
  const idxCmHrs = findIdx(['نفرساعت cm', 'cm_hours']);
  const idxPerf = findIdx(['عملکرد', 'performance']);
  const idxQual = findIdx(['کیفیت', 'quality']);
  const idxCost = findIdx(['هزینه', 'cost']);

  if (idxName === -1 && idxCode === -1) {
    return {
      equipments: [],
      errors: [
        'ستون‌های «کد تجهیز» یا «نام تجهیز» در سطر اول شناسایی نشدند. لطفاً از فایل الگو استفاده کنید.',
      ],
    };
  }

  const equipments: Equipment[] = [];
  const errors: string[] = [];

  for (let r = 1; r < lines.length; r++) {
    const cols = splitCSVLine(lines[r], delimiter);
    const name = (idxName >= 0 ? cols[idxName] : '') || `تجهیز ${r}`;
    const code = (idxCode >= 0 ? cols[idxCode] : '') || `EQ-${100 + r}`;
    if (!name.trim() && !code.trim()) continue;

    const rawCrit = (idxCrit >= 0 ? cols[idxCrit] : 'B').toUpperCase();
    const criticality: CriticalityLevel = rawCrit.includes('A')
      ? 'A'
      : rawCrit.includes('C')
      ? 'C'
      : 'B';

    const rawStatus = (idxStatus >= 0 ? cols[idxStatus] : '').toLowerCase();
    let status: EquipmentStatus = 'operational';
    if (rawStatus.includes('crit') || rawStatus.includes('بحران')) status = 'critical';
    else if (rawStatus.includes('warn') || rawStatus.includes('پایش') || rawStatus.includes('هشدار'))
      status = 'warning';
    else if (rawStatus.includes('maint') || rawStatus.includes('تعمیر')) status = 'maintenance';

    const scheduledHours = Math.max(1, parseNumeric(idxSched >= 0 ? cols[idxSched] : undefined, 720));
    const unplannedFailures = Math.max(0, Math.round(parseNumeric(idxFail >= 0 ? cols[idxFail] : undefined, 0)));
    const correctiveDowntimeHours = Math.max(0, parseNumeric(idxCorrDown >= 0 ? cols[idxCorrDown] : undefined, 0));

    if (correctiveDowntimeHours > scheduledHours) {
      errors.push(`سطر ${r + 1} (${code}): ساعت توقف بیشتر از ساعت برنامه‌ریزی‌شده بود و تعدیل شد.`);
    }

    equipments.push({
      id: `imp-${Date.now()}-${r}`,
      code,
      name,
      unit: (idxUnit >= 0 ? cols[idxUnit] : '') || 'خط تولید عمومی',
      criticality,
      manufacturer: (idxMfg >= 0 ? cols[idxMfg] : '') || 'نامشخص',
      model: (idxModel >= 0 ? cols[idxModel] : '') || '-',
      powerSpec: (idxSpec >= 0 ? cols[idxSpec] : '') || '-',
      installYear: parseNumeric(idxYear >= 0 ? cols[idxYear] : undefined, 1398),
      replacementValueM: Math.max(10, parseNumeric(idxRav >= 0 ? cols[idxRav] : undefined, 2500)),
      status,
      scheduledHours,
      unplannedFailures,
      correctiveDowntimeHours: Math.min(scheduledHours, correctiveDowntimeHours),
      plannedPmDowntimeHours: Math.max(0, parseNumeric(idxPlanDown >= 0 ? cols[idxPlanDown] : undefined, 4)),
      pmScheduledCount: Math.max(0, Math.round(parseNumeric(idxPmSched >= 0 ? cols[idxPmSched] : undefined, 6))),
      pmCompletedOnTimeCount: Math.max(0, Math.round(parseNumeric(idxPmComp >= 0 ? cols[idxPmComp] : undefined, 6))),
      pmTotalHours: Math.max(0, parseNumeric(idxPmHrs >= 0 ? cols[idxPmHrs] : undefined, 12)),
      cmTotalHours: Math.max(0, parseNumeric(idxCmHrs >= 0 ? cols[idxCmHrs] : undefined, correctiveDowntimeHours * 1.5)),
      performanceRate: Math.min(100, Math.max(10, parseNumeric(idxPerf >= 0 ? cols[idxPerf] : undefined, 92))),
      qualityRate: Math.min(100, Math.max(10, parseNumeric(idxQual >= 0 ? cols[idxQual] : undefined, 98))),
      maintenanceCostM: Math.max(0, parseNumeric(idxCost >= 0 ? cols[idxCost] : undefined, 35)),
    });
  }

  return { equipments, errors };
}
