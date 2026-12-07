import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ClipboardList,
  Cpu,
  Database,
  Factory,
  FileSpreadsheet,
  Menu,
  Plus,
  Wrench,
  X,
} from 'lucide-react';
import { FACTORY_PRESETS } from './data/factoryPresets';
import { Equipment, MaintenanceLog, MaintenanceType } from './types/maintenance';
import {
  attachEquipmentKPIs,
  calculatePlantKPIs,
  exportEquipmentsToCSV,
  formatInt,
  formatNumber,
} from './utils/kpiEngine';
import { KpiSummaryStrip } from './components/KpiSummaryStrip';
import { ChartsSection } from './components/ChartsSection';
import { EquipmentTable } from './components/EquipmentTable';
import { EquipmentDetailDrawer } from './components/EquipmentDetailDrawer';
import { EquipmentModal } from './components/EquipmentModal';
import { LogWorkOrderModal } from './components/LogWorkOrderModal';
import { MaintenanceLogView } from './components/MaintenanceLogView';
import { DataImportView } from './components/DataImportView';
import { RigSystemsGrid, STANDARD_RIG_SYSTEM_META } from './components/RigSystemsGrid';
import { AvalaiAnalystView } from './components/AvalaiAnalystView';

type ActiveTab = 'overview' | 'equipments' | 'logs' | 'ai-analyst' | 'import';

const STORAGE_KEY = 'industrial_maintenance_dashboard_v1';

interface StoredState {
  plantTitle: string;
  periodLabel: string;
  equipments: Equipment[];
  logs: MaintenanceLog[];
}

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredState;
      if (Array.isArray(parsed.equipments) && Array.isArray(parsed.logs)) {
        // If user still has the unmodified old default preset, upgrade cleanly to Drilling Rig preset
        const oldAutomotive = FACTORY_PRESETS.find((p) => p.id === 'automotive-parts');
        const isUnmodifiedOldDefault =
          oldAutomotive &&
          parsed.plantTitle === oldAutomotive.title &&
          parsed.equipments.length === oldAutomotive.equipments.length &&
          parsed.logs.length === oldAutomotive.logs.length;
        const isOldMergedRigPreset =
          parsed.equipments.length === 9 &&
          parsed.logs.length === 5 &&
          parsed.equipments.some(
            (e) =>
              e.unit === 'سیستم دوار و بالابری' ||
              e.unit === 'تولید برق و نیروگاه دکل' ||
              e.unit === 'سیستم کنترل فوران و ایمنی'
          );

        if (!isUnmodifiedOldDefault && !isOldMergedRigPreset) {
          if (
            parsed.plantTitle ===
            'شرکت ملی و مهندسی دکل‌های حفاری · دکل ۲۰۰۰ اسب‌بخار (Rig #34)'
          ) {
            return {
              ...parsed,
              plantTitle: 'NDC 117',
            };
          }
          return parsed;
        }
      }
    }
  } catch {
    // Fallback to default preset
  }
  const defaultPreset = FACTORY_PRESETS[0];
  return {
    plantTitle: defaultPreset.title,
    periodLabel: defaultPreset.periodLabel,
    equipments: defaultPreset.equipments,
    logs: defaultPreset.logs,
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [plantTitle, setPlantTitle] = useState<string>(initial.plantTitle);
  const [periodLabel, setPeriodLabel] = useState<string>(initial.periodLabel);
  const [equipments, setEquipments] = useState<Equipment[]>(initial.equipments);
  const [logs, setLogs] = useState<MaintenanceLog[]>(initial.logs);

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [unitScope, setUnitScope] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);
  const [aiFocusEquipmentId, setAiFocusEquipmentId] = useState<string | null>(null);
  const [equipmentModalOpen, setEquipmentModalOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState<Equipment | null>(null);

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logDefaultEquipmentId, setLogDefaultEquipmentId] = useState<string | null>(null);
  const [logDefaultType, setLogDefaultType] = useState<MaintenanceType>('EM');

  useEffect(() => {
    try {
      const payload: StoredState = { plantTitle, periodLabel, equipments, logs };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [plantTitle, periodLabel, equipments, logs]);

  const allUnits = useMemo(() => {
    const standardOrder = STANDARD_RIG_SYSTEM_META.map((s) => s.name);
    return Array.from(new Set(equipments.map((e) => e.unit))).sort((a, b) => {
      const idxA = standardOrder.indexOf(a);
      const idxB = standardOrder.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b, 'fa');
    });
  }, [equipments]);

  // Scoped equipments for Overview dashboard unit filter
  const scopedEquipments = useMemo(() => {
    if (unitScope === 'all') return equipments;
    return equipments.filter((e) => e.unit === unitScope);
  }, [equipments, unitScope]);

  const enrichedAll = useMemo(() => attachEquipmentKPIs(equipments), [equipments]);
  const enrichedScoped = useMemo(
    () => attachEquipmentKPIs(scopedEquipments),
    [scopedEquipments]
  );
  const fullPlantKpis = useMemo(
    () => calculatePlantKPIs(equipments, logs),
    [equipments, logs]
  );
  const plantKpis = useMemo(
    () => calculatePlantKPIs(scopedEquipments, logs),
    [scopedEquipments, logs]
  );

  const selectedEquipment = useMemo(
    () => enrichedAll.find((e) => e.id === selectedEquipmentId) ?? null,
    [enrichedAll, selectedEquipmentId]
  );

  const criticalEquipments = useMemo(
    () =>
      enrichedScoped
        .filter((e) => e.kpis.healthScore === 'critical')
        .sort((a, b) => a.kpis.availability - b.kpis.availability),
    [enrichedScoped]
  );

  // Handlers
  const handleSaveEquipment = (saved: Equipment) => {
    setEquipments((prev) => {
      const exists = prev.some((e) => e.id === saved.id);
      if (exists) {
        return prev.map((e) => (e.id === saved.id ? saved : e));
      }
      return [saved, ...prev];
    });
  };

  const handleDeleteEquipment = (id: string) => {
    setEquipments((prev) => prev.filter((e) => e.id !== id));
    setLogs((prev) => prev.filter((l) => l.equipmentId !== id));
  };

  const handleOpenAddModal = () => {
    setEditingEquipment(null);
    setEquipmentModalOpen(true);
  };

  const handleOpenEditModal = (eq: Equipment) => {
    setEditingEquipment(eq);
    setEquipmentModalOpen(true);
  };

  const handleOpenLogModal = (eqId: string | null = null, type: MaintenanceType = 'EM') => {
    setLogDefaultEquipmentId(eqId);
    setLogDefaultType(type);
    setLogModalOpen(true);
  };

  const handleSubmitWorkOrder = (
    payload: Omit<MaintenanceLog, 'id' | 'equipmentCode' | 'equipmentName' | 'unit'>
  ) => {
    const target = equipments.find((e) => e.id === payload.equipmentId);
    if (!target) return;

    const newLog: MaintenanceLog = {
      id: `log-${Date.now()}`,
      equipmentCode: target.code,
      equipmentName: target.name,
      unit: target.unit,
      ...payload,
    };

    setLogs((prev) => [newLog, ...prev]);

    // Update the equipment's metrics dynamically
    setEquipments((prev) =>
      prev.map((eq) => {
        if (eq.id !== target.id) return eq;
        if (payload.type === 'PM') {
          return {
            ...eq,
            plannedPmDowntimeHours: Math.min(
              eq.scheduledHours - eq.correctiveDowntimeHours,
              eq.plannedPmDowntimeHours + payload.downtimeHours
            ),
            pmScheduledCount: eq.pmScheduledCount + 1,
            pmCompletedOnTimeCount: eq.pmCompletedOnTimeCount + 1,
            pmTotalHours: eq.pmTotalHours + payload.workHours,
            maintenanceCostM: eq.maintenanceCostM + payload.costM,
          };
        }
        // EM or CM breakdown/corrective
        const isBreakdown = payload.type === 'EM';
        const nextCorrective = Math.min(
          eq.scheduledHours - eq.plannedPmDowntimeHours,
          eq.correctiveDowntimeHours + payload.downtimeHours
        );
        const nextAvail =
          ((eq.scheduledHours - nextCorrective - eq.plannedPmDowntimeHours) /
            Math.max(1, eq.scheduledHours)) *
          100;

        return {
          ...eq,
          unplannedFailures: eq.unplannedFailures + (isBreakdown ? 1 : 0),
          correctiveDowntimeHours: nextCorrective,
          cmTotalHours: eq.cmTotalHours + payload.workHours,
          maintenanceCostM: eq.maintenanceCostM + payload.costM,
          status:
            nextAvail < 88 && eq.criticality === 'A'
              ? 'critical'
              : eq.status === 'operational' && isBreakdown
              ? 'warning'
              : eq.status,
        };
      })
    );
  };

  const handleImportEquipments = (imported: Equipment[], mode: 'replace' | 'append') => {
    if (mode === 'replace') {
      setEquipments(imported);
      setLogs([]);
      setPlantTitle('کارخانه سفارشی (داده واردشده)');
      setPeriodLabel('دوره پایش جاری');
      setUnitScope('all');
    } else {
      setEquipments((prev) => [...imported, ...prev]);
    }
    setActiveTab('overview');
  };

  const handleLoadPreset = (presetId: string) => {
    const found = FACTORY_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setPlantTitle(found.title);
    setPeriodLabel(found.periodLabel);
    setEquipments(found.equipments);
    setLogs(found.logs);
    setUnitScope('all');
    setActiveTab('overview');
  };

  const handleClearAll = () => {
    setPlantTitle('کارخانه جدید');
    setPeriodLabel('دوره پایش جاری');
    setEquipments([]);
    setLogs([]);
    setUnitScope('all');
    setActiveTab('equipments');
  };

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof Activity }> = [
    { id: 'overview', label: 'داشبورد شاخص‌های نت', icon: Activity },
    { id: 'equipments', label: 'مشخصات تجهیزات دکل', icon: Database },
    { id: 'logs', label: 'سوابق تعمیرات و توقفات', icon: Wrench },
    { id: 'ai-analyst', label: 'تحلیلگر هوشمند AvalAI', icon: Cpu },
    { id: 'import', label: 'ورود داده و استانداردها', icon: FileSpreadsheet },
  ];

  const currentTabTitle =
    navItems.find((n) => n.id === activeTab)?.label ?? 'داشبورد شاخص‌های نت';

  return (
    <div className="min-h-screen flex relative bg-slate-900 text-slate-900">
      {/* Full-Viewport Drilling Rig Atmospheric Backdrop with Zero-Broken-Image Fallback */}
      <div
        className="fixed inset-0 z-0 pointer-events-none bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 no-print"
        aria-hidden="true"
      >
        <img
          src="/src/assets/images/drilling_rig_backdrop_1796025364792.jpg"
          alt="پس‌زمینه دکل حفاری نفت و گاز"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 bg-slate-50/80 backdrop-blur-[2px]" />
      </div>

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 right-0 z-40 h-screen w-64 bg-white/95 backdrop-blur-sm border-l border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand */}
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-blue-700 text-white flex items-center justify-center shrink-0">
                <Factory className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm text-slate-900 truncate whitespace-nowrap">
                پایش‌گر نت صنعتی
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-800 rounded"
              aria-label="بستن منو"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Plant Context Summary */}
          <div className="px-5 py-4 border-b border-slate-100">
            <div className="text-[11px] font-medium text-slate-400">واحد صنعتی فعال</div>
            <div className="text-xs font-semibold text-slate-900 mt-1 leading-snug">
              {plantTitle}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 tabular-nums">{periodLabel}</div>
          </div>

          {/* Navigation */}
          <nav className="p-3 space-y-1" aria-label="منوی اصلی">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 text-blue-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Plant Fleet Snapshot */}
        <div className="p-4 border-t border-slate-200 space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span>کل تجهیزات ثبت‌شده</span>
            <span className="font-bold tabular-nums text-slate-900">
              {formatInt(equipments.length)}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>تجهیزات نیازمند اقدام</span>
            <span
              className={`font-bold tabular-nums ${
                plantKpis.criticalCount > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {formatInt(plantKpis.criticalCount + plantKpis.warningCount)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => exportEquipmentsToCSV(equipments, true)}
            disabled={equipments.length === 0}
            className="w-full mt-1 py-2 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-md transition-colors text-center whitespace-nowrap"
          >
            خروجی اکسل گزارش شاخص‌ها
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Top Bar */}
        <header className="h-16 bg-white/92 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-md"
              aria-label="باز کردن منو"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
              <span className="hidden sm:inline whitespace-nowrap">پایش نت کارخانه</span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="text-sm font-bold text-slate-900 truncate whitespace-nowrap">
                {currentTabTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenLogModal(null, 'EM')}
              disabled={equipments.length === 0}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>ثبت رویداد تعمیر</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن تجهیز</span>
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-5">
          {activeTab === 'overview' && (
            <>
              {/* Drilling Rig Site Visual Header Banner */}
              <section
                aria-label="نمای کلی سایت دکل حفاری"
                className="relative overflow-hidden rounded-lg border border-slate-800/30 bg-slate-900 text-white min-h-[144px] flex flex-col justify-end"
              >
                <img
                  src="/src/assets/images/drilling_rig_backdrop_1796025364792.jpg"
                  alt="نمای دکل حفاری خشکی در حال عملیات"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-[50%_38%]"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-l from-slate-950/92 via-slate-900/75 to-slate-900/35"
                  aria-hidden="true"
                />
                <div className="relative z-10 p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="text-xs text-amber-300 font-medium flex flex-wrap items-center gap-2">
                      <span>پایش عملیاتی تجهیزات دکل و ناوگان حفاری</span>
                      <span aria-hidden="true">·</span>
                      <span>استاندارد EN 15341 / API</span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold text-white leading-snug text-balance">
                      {plantTitle}
                    </h2>
                    <div className="text-xs text-slate-200 flex flex-wrap items-center gap-2 tabular-nums">
                      <span>{periodLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatInt(scopedEquipments.length)} تجهیز فعال در محاسبه شاخص‌ها</span>
                    </div>
                  </div>

                  {allUnits.length > 0 && (
                    <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                      <button
                        type="button"
                        onClick={() => setUnitScope('all')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                          unitScope === 'all'
                            ? 'bg-white text-slate-900 border-white'
                            : 'bg-slate-900/65 text-slate-100 border-white/25 hover:bg-slate-900/90'
                        }`}
                      >
                        کل دکل
                      </button>
                      {allUnits.map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => setUnitScope(unit)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                            unitScope === unit
                              ? 'bg-white text-slate-900 border-white'
                              : 'bg-slate-900/65 text-slate-100 border-white/25 hover:bg-slate-900/90'
                          }`}
                        >
                          {unit}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {equipments.length === 0 ? (
                <section className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-3">
                  <h2 className="text-base font-bold text-slate-900">
                    داشبورد آماده دریافت مشخصات تجهیزات کارخانه شماست
                  </h2>
                  <p className="text-xs text-slate-500 max-w-lg mx-auto leading-relaxed">
                    برای محاسبه خودکار شاخص‌های Availability، MTBF، MTTR، OEE و انطباق PM، می‌توانید تجهیزات خود را به‌صورت دستی ثبت کنید یا جدول اکسل تجهیزات را وارد نمایید.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleOpenAddModal}
                      className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                    >
                      ثبت اولین تجهیز
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('import')}
                      className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                    >
                      ورود گروهی از Excel / CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadPreset('drilling-rig')}
                      className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                    >
                      بارگذاری نمونه دکل حفاری NDC 117
                    </button>
                  </div>
                </section>
              ) : (
                <>
                  {/* Executive 6-KPI Strip */}
                  <KpiSummaryStrip kpis={plantKpis} />

                  {/* Standard Drilling Rig Systems Categorization */}
                  <RigSystemsGrid
                    unitBreakdown={fullPlantKpis.unitBreakdown}
                    activeUnitScope={unitScope}
                    onSelectUnit={(unit) => setUnitScope(unit)}
                  />

                  {/* Critical Priority Strip (Only if critical assets exist) */}
                  {criticalEquipments.length > 0 && (
                    <section
                      aria-label="هشدار تجهیزات بحرانی"
                      className="bg-white border border-red-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertOctagon className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-bold text-red-800">
                            {formatInt(criticalEquipments.length)} تجهیز در وضعیت بحرانی یا افت شدید دسترس‌پذیری
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {criticalEquipments.map((c, idx) => (
                              <span key={c.id}>
                                {idx > 0 && ' · '}
                                <button
                                  type="button"
                                  onClick={() => setSelectedEquipmentId(c.id)}
                                  className="font-medium text-slate-900 hover:text-blue-700 underline decoration-slate-300"
                                >
                                  <span className="font-mono">{c.code}</span> ({c.name}:{' '}
                                  {formatNumber(c.kpis.availability, 1)}٪)
                                </button>
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedEquipmentId(criticalEquipments[0].id)}
                        className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
                      >
                        بررسی اولین تجهیز بحرانی
                      </button>
                    </section>
                  )}

                  {/* Pareto, Reliability Quadrant, Unit Breakdown & Root Cause */}
                  <ChartsSection
                    plantKpis={plantKpis}
                    equipments={enrichedScoped}
                    onSelectEquipment={(id) => setSelectedEquipmentId(id)}
                    onSelectUnit={(unit) => setUnitScope(unit)}
                  />

                  {/* Equipment Table */}
                  <EquipmentTable
                    equipments={enrichedScoped}
                    onSelectEquipment={(id) => setSelectedEquipmentId(id)}
                    onAddEquipment={handleOpenAddModal}
                    compactTitle="جدول پایش تجهیزات به تفکیک سیستم"
                    defaultGroupBySystem={true}
                  />
                </>
              )}
            </>
          )}

          {activeTab === 'equipments' && (
            <EquipmentTable
              equipments={enrichedAll}
              onSelectEquipment={(id) => setSelectedEquipmentId(id)}
              onAddEquipment={handleOpenAddModal}
              compactTitle="شناسنامه کامل تجهیزات و شاخص‌های فردی"
              defaultGroupBySystem={true}
            />
          )}

          {activeTab === 'logs' && (
            <MaintenanceLogView
              logs={logs}
              onOpenNewLog={() => handleOpenLogModal(null, 'EM')}
              onSelectEquipment={(id) => setSelectedEquipmentId(id)}
            />
          )}

          {activeTab === 'ai-analyst' && (
            <AvalaiAnalystView
              plantTitle={plantTitle}
              periodLabel={periodLabel}
              plantKpis={fullPlantKpis}
              equipments={enrichedAll}
              logs={logs}
              initialFocusEquipmentId={aiFocusEquipmentId}
            />
          )}

          {activeTab === 'import' && (
            <DataImportView
              equipments={equipments}
              onImportEquipments={handleImportEquipments}
              onLoadPreset={handleLoadPreset}
              onClearAll={handleClearAll}
            />
          )}
        </main>
      </div>

      {/* Drawers & Modals */}
      <EquipmentDetailDrawer
        equipment={selectedEquipment}
        logs={logs}
        onClose={() => setSelectedEquipmentId(null)}
        onEdit={(eq) => {
          setSelectedEquipmentId(null);
          handleOpenEditModal(eq);
        }}
        onDelete={handleDeleteEquipment}
        onLogWorkOrder={(eqId, defaultType) => {
          setSelectedEquipmentId(null);
          handleOpenLogModal(eqId, defaultType);
        }}
        onAnalyzeWithAvalai={(eqId) => {
          setSelectedEquipmentId(null);
          setAiFocusEquipmentId(eqId);
          setActiveTab('ai-analyst');
        }}
      />

      <EquipmentModal
        isOpen={equipmentModalOpen}
        editingEquipment={editingEquipment}
        existingUnits={allUnits}
        onClose={() => setEquipmentModalOpen(false)}
        onSave={handleSaveEquipment}
      />

      <LogWorkOrderModal
        isOpen={logModalOpen}
        equipments={equipments}
        defaultEquipmentId={logDefaultEquipmentId}
        defaultType={logDefaultType}
        onClose={() => setLogModalOpen(false)}
        onSubmit={handleSubmitWorkOrder}
      />
    </div>
  );
}
