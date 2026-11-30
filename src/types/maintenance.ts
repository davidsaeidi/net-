export type CriticalityLevel = 'A' | 'B' | 'C';

export type EquipmentStatus = 'operational' | 'warning' | 'critical' | 'maintenance';

export type MaintenanceType = 'PM' | 'CM' | 'EM';

export type FailureCategory =
  | 'مکانیکی'
  | 'برقی و الکترونیک'
  | 'هیدرولیک و پنوماتیک'
  | 'ابزاردقیق و کنترل'
  | 'روانکاری و حرارتی'
  | 'خطای اپراتوری';

export interface Equipment {
  id: string;
  code: string;
  name: string;
  unit: string;
  criticality: CriticalityLevel;
  manufacturer: string;
  model: string;
  powerSpec: string;
  installYear: number;
  replacementValueM: number; // Replacement Asset Value in Million Toman
  status: EquipmentStatus;
  // Operational & Maintenance Period Metrics (e.g. Quarterly / Annualized)
  scheduledHours: number; // Planned operating hours in period
  unplannedFailures: number; // Breakdown count
  correctiveDowntimeHours: number; // Unplanned repair downtime hours
  plannedPmDowntimeHours: number; // Planned PM downtime hours
  pmScheduledCount: number; // Scheduled PM tasks
  pmCompletedOnTimeCount: number; // Completed PM tasks on schedule
  pmTotalHours: number; // Labor/work hours spent on PM
  cmTotalHours: number; // Labor/work hours spent on CM/EM
  performanceRate: number; // % (0 - 100) for OEE
  qualityRate: number; // % (0 - 100) for OEE
  maintenanceCostM: number; // Maintenance cost in Million Toman
}

export interface MaintenanceLog {
  id: string;
  equipmentId: string;
  equipmentCode: string;
  equipmentName: string;
  unit: string;
  date: string; // Persian date string e.g. 1405/08/14
  type: MaintenanceType; // PM = پیشگیرانه, CM = اصلاحی برنامه‌ریزی‌شده, EM = اضطراری
  category: FailureCategory | 'سرویس دوره‌ای';
  downtimeHours: number;
  workHours: number;
  costM: number;
  description: string;
  technician: string;
}

export interface EquipmentKPIs {
  uptimeHours: number;
  totalDowntimeHours: number;
  availability: number; // %
  inherentAvailability: number; // MTBF / (MTBF + MTTR) * 100
  mtbf: number; // hours
  mttr: number; // hours
  failureRatePer1000h: number; // λ per 1000 operating hours
  oee: number; // %
  pmCompliance: number; // %
  plannedRatio: number; // % of total maintenance hours that are planned
  costToRavPercent: number; // Annualized % or Period %
  healthScore: 'healthy' | 'attention' | 'critical';
}

export interface EquipmentWithKPIs extends Equipment {
  kpis: EquipmentKPIs;
}

export interface UnitKPIs {
  unit: string;
  equipmentCount: number;
  totalScheduledHours: number;
  totalDowntimeHours: number;
  totalFailures: number;
  availability: number;
  mtbf: number;
  mttr: number;
  oee: number;
  pmCompliance: number;
  totalCostM: number;
}

export interface PlantKPIs {
  totalEquipments: number;
  criticalCount: number;
  warningCount: number;
  operationalCount: number;
  totalScheduledHours: number;
  totalUptimeHours: number;
  totalCorrectiveDowntime: number;
  totalPlannedDowntime: number;
  totalFailures: number;
  availability: number; // %
  mtbf: number; // hours
  mttr: number; // hours
  oee: number; // %
  pmCompliance: number; // %
  plannedMaintenanceRatio: number; // %
  totalMaintenanceCostM: number;
  totalRavM: number;
  costToRavPercent: number;
  unitBreakdown: UnitKPIs[];
  paretoDowntime: Array<{
    id: string;
    code: string;
    name: string;
    unit: string;
    criticality: CriticalityLevel;
    downtimeHours: number;
    failures: number;
    cumulativePercent: number;
  }>;
  failureCategoryBreakdown: Array<{
    category: string;
    count: number;
    downtimeHours: number;
  }>;
}

export interface FactoryPreset {
  id: string;
  title: string;
  industry: string;
  periodLabel: string;
  equipments: Equipment[];
  logs: MaintenanceLog[];
}
