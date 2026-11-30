import { AlertOctagon, AlertTriangle, CheckCircle2, Wrench } from 'lucide-react';
import { CriticalityLevel, EquipmentStatus } from '../types/maintenance';
import { getStatusLabel } from '../utils/kpiEngine';

interface StatusIndicatorProps {
  status: EquipmentStatus;
}

export function StatusIndicator({ status }: StatusIndicatorProps) {
  switch (status) {
    case 'operational':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{getStatusLabel(status)}</span>
        </span>
      );
    case 'warning':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" aria-hidden="true" />
          <span>{getStatusLabel(status)}</span>
        </span>
      );
    case 'maintenance':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap">
          <Wrench className="w-3.5 h-3.5 shrink-0 text-blue-600" aria-hidden="true" />
          <span>{getStatusLabel(status)}</span>
        </span>
      );
    case 'critical':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
          <AlertOctagon className="w-3.5 h-3.5 shrink-0 text-red-600" aria-hidden="true" />
          <span>{getStatusLabel(status)}</span>
        </span>
      );
  }
}

interface CriticalityTextProps {
  level: CriticalityLevel;
}

export function CriticalityText({ level }: CriticalityTextProps) {
  const colorClass =
    level === 'A'
      ? 'text-red-700 font-semibold'
      : level === 'B'
      ? 'text-amber-700 font-medium'
      : 'text-slate-600 font-medium';

  const label = level === 'A' ? 'A · حیاتی' : level === 'B' ? 'B · مهم' : 'C · عمومی';

  return <span className={`text-xs whitespace-nowrap ${colorClass}`}>{label}</span>;
}
