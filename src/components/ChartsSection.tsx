import { useState } from 'react';
import { EquipmentWithKPIs, PlantKPIs } from '../types/maintenance';
import { formatInt, formatNumber } from '../utils/kpiEngine';

interface ChartsSectionProps {
  plantKpis: PlantKPIs;
  equipments: EquipmentWithKPIs[];
  onSelectEquipment: (id: string) => void;
  onSelectUnit?: (unit: string) => void;
}

export function ChartsSection({
  plantKpis,
  equipments,
  onSelectEquipment,
  onSelectUnit,
}: ChartsSectionProps) {
  const [hoveredParetoId, setHoveredParetoId] = useState<string | null>(null);
  const [hoveredScatterId, setHoveredScatterId] = useState<string | null>(null);

  const paretoData = plantKpis.paretoDowntime;
  const maxDowntime = Math.max(10, ...paretoData.map((d) => d.downtimeHours));

  // Scatter plot bounds (MTBF vs MTTR)
  const maxMtbf = Math.max(500, ...equipments.map((e) => e.kpis.mtbf * 1.1));
  const maxMttr = Math.max(12, ...equipments.map((e) => e.kpis.mttr * 1.15));
  const hoveredScatterEq = equipments.find((e) => e.id === hoveredScatterId);
  const hoveredParetoItem = paretoData.find((p) => p.id === hoveredParetoId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* 1. Pareto Downtime Chart (Bad Actors) */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              تحلیل پارتو ساعات توقف اضطراری (Bad Actors)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              تجهیزاتی که بیشترین سهم توقف ناخواسته را ایجاد کرده‌اند · برای جزئیات روی ستون کلیک کنید
            </p>
          </div>
          {hoveredParetoItem ? (
            <div className="text-xs text-slate-700 tabular-nums text-left bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
              <span className="font-mono font-semibold text-slate-900">{hoveredParetoItem.code}</span>
              {' · '}
              <span>{formatNumber(hoveredParetoItem.downtimeHours, 1)} ساعت توقف</span>
              {' · '}
              <span>تجمع: {formatNumber(hoveredParetoItem.cumulativePercent, 1)}٪</span>
            </div>
          ) : (
            <div className="flex items-center gap-4 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-blue-700 inline-block rounded-xs" />
                ساعت توقف
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-amber-600 inline-block" />
                درصد تجمعی (خط ۸۰٪)
              </span>
            </div>
          )}
        </div>

        {paretoData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-sm text-slate-400">
            داده‌ای برای ترسیم نمودار پارتو وجود ندارد.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 640 270"
              className="w-full h-64 min-w-[460px]"
              role="img"
              aria-label="نمودار پارتو ساعات توقف تجهیزات"
            >
              {/* Horizontal Gridlines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const y = 215 - ratio * 180;
                const val = maxDowntime * ratio;
                return (
                  <g key={idx}>
                    <line
                      x1="48"
                      y1={y}
                      x2="592"
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={idx === 0 ? undefined : '3 3'}
                    />
                    <text
                      x="40"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {Math.round(val)}h
                    </text>
                    <text
                      x="600"
                      y={y + 4}
                      textAnchor="start"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {Math.round(ratio * 100)}%
                    </text>
                  </g>
                );
              })}

              {/* 80% Pareto Threshold Line */}
              <line
                x1="48"
                y1={215 - 0.8 * 180}
                x2="592"
                y2={215 - 0.8 * 180}
                stroke="#D97706"
                strokeWidth="1"
                strokeDasharray="4 4"
                opacity="0.65"
              />

              {/* Bars */}
              {paretoData.map((item, idx) => {
                const slotWidth = 544 / paretoData.length;
                const barWidth = Math.min(44, slotWidth * 0.58);
                const cx = 48 + idx * slotWidth + slotWidth / 2;
                const barHeight = (item.downtimeHours / maxDowntime) * 180;
                const barY = 215 - barHeight;
                const isHovered = hoveredParetoId === item.id;
                const barColor =
                  item.criticality === 'A' && item.downtimeHours > 40
                    ? isHovered
                      ? '#B91C1C'
                      : '#DC2626'
                    : isHovered
                    ? '#1E40AF'
                    : '#1D4ED8';

                return (
                  <g
                    key={item.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredParetoId(item.id)}
                    onMouseLeave={() => setHoveredParetoId(null)}
                    onClick={() => onSelectEquipment(item.id)}
                  >
                    <rect
                      x={cx - barWidth / 2}
                      y={barY}
                      width={barWidth}
                      height={Math.max(2, barHeight)}
                      rx="2"
                      fill={barColor}
                      className="transition-colors duration-150"
                    />
                    <text
                      x={cx}
                      y={barY - 6}
                      textAnchor="middle"
                      className="fill-slate-700 text-[10px] font-mono font-medium"
                    >
                      {Math.round(item.downtimeHours)}
                    </text>
                    <text
                      x={cx}
                      y={233}
                      textAnchor="middle"
                      className="fill-slate-700 text-[10px] font-mono font-medium"
                    >
                      {item.code}
                    </text>
                    <text
                      x={cx}
                      y={248}
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px]"
                    >
                      {item.name.length > 13 ? item.name.slice(0, 12) + '…' : item.name}
                    </text>
                  </g>
                );
              })}

              {/* Cumulative % Polyline */}
              {paretoData.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#D97706"
                  strokeWidth="2"
                  points={paretoData
                    .map((item, idx) => {
                      const slotWidth = 544 / paretoData.length;
                      const cx = 48 + idx * slotWidth + slotWidth / 2;
                      const cy = 215 - (item.cumulativePercent / 100) * 180;
                      return `${cx},${cy}`;
                    })
                    .join(' ')}
                />
              )}

              {paretoData.map((item, idx) => {
                const slotWidth = 544 / paretoData.length;
                const cx = 48 + idx * slotWidth + slotWidth / 2;
                const cy = 215 - (item.cumulativePercent / 100) * 180;
                return (
                  <circle
                    key={`pt-${item.id}`}
                    cx={cx}
                    cy={cy}
                    r={hoveredParetoId === item.id ? 4.5 : 3}
                    fill="#FFFFFF"
                    stroke="#D97706"
                    strokeWidth="2"
                  />
                );
              })}
            </svg>
          </div>
        )}
      </section>

      {/* 2. Reliability Quadrant: MTBF vs MTTR */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              ماتریس قابلیت اطمینان (MTBF در برابر MTTR)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ناحیه ایده‌آل: MTBF بالا (راست) و MTTR پایین (پایین)
            </p>
          </div>
        </div>

        <div className="relative">
          <svg
            viewBox="0 0 420 250"
            className="w-full h-56"
            role="img"
            aria-label="ماتریس پراکندگی MTBF و MTTR تجهیزات"
          >
            {/* Ideal zone subtle tint (bottom-right: High MTBF, Low MTTR) */}
            <rect
              x="215"
              y="112"
              width="175"
              height="98"
              fill="#ECFDF5"
              opacity="0.6"
            />
            {/* Danger zone subtle tint (top-left: Low MTBF, High MTTR) */}
            <rect
              x="46"
              y="18"
              width="169"
              height="94"
              fill="#FEF2F2"
              opacity="0.6"
            />

            {/* Axes & Quadrant lines */}
            <line x1="46" y1="210" x2="390" y2="210" stroke="#CBD5E1" />
            <line x1="46" y1="18" x2="46" y2="210" stroke="#CBD5E1" />
            <line
              x1="215"
              y1="18"
              x2="215"
              y2="210"
              stroke="#94A3B8"
              strokeDasharray="3 3"
              opacity="0.5"
            />
            <line
              x1="46"
              y1="112"
              x2="390"
              y2="112"
              stroke="#94A3B8"
              strokeDasharray="3 3"
              opacity="0.5"
            />

            {/* Quadrant Labels */}
            <text x="54" y="32" className="fill-red-700 text-[10px] font-medium">
              نیازمند بازمهندسی فوری
            </text>
            <text x="382" y="200" textAnchor="end" className="fill-emerald-700 text-[10px] font-medium">
              پایدار و مطلوب
            </text>

            {/* Axis captions */}
            <text x="218" y="238" textAnchor="middle" className="fill-slate-500 text-[10px]">
              MTBF (ساعت کارکرد بین خرابی‌ها) ←
            </text>
            <text
              x="16"
              y="114"
              textAnchor="middle"
              transform="rotate(-90 16 114)"
              className="fill-slate-500 text-[10px]"
            >
              MTTR (ساعت تعمیر)
            </text>

            {/* Axis Ticks */}
            <text x="46" y="224" textAnchor="middle" className="fill-slate-400 text-[9px] font-mono">
              0
            </text>
            <text x="215" y="224" textAnchor="middle" className="fill-slate-400 text-[9px] font-mono">
              {Math.round(maxMtbf / 2)}h
            </text>
            <text x="385" y="224" textAnchor="middle" className="fill-slate-400 text-[9px] font-mono">
              {Math.round(maxMtbf)}h
            </text>
            <text x="40" y="212" textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
              0
            </text>
            <text x="40" y="115" textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
              {Math.round(maxMttr / 2)}h
            </text>
            <text x="40" y="24" textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
              {Math.round(maxMttr)}h
            </text>

            {/* Points */}
            {equipments.map((eq) => {
              const cx = 46 + Math.min(1, eq.kpis.mtbf / maxMtbf) * 340;
              const cy = 210 - Math.min(1, eq.kpis.mttr / maxMttr) * 188;
              const isHovered = hoveredScatterId === eq.id;
              const fill =
                eq.kpis.healthScore === 'critical'
                  ? '#DC2626'
                  : eq.kpis.healthScore === 'attention'
                  ? '#D97706'
                  : '#16A34A';

              return (
                <g
                  key={eq.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredScatterId(eq.id)}
                  onMouseLeave={() => setHoveredScatterId(null)}
                  onClick={() => onSelectEquipment(eq.id)}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 7.5 : eq.criticality === 'A' ? 5.5 : 4.5}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                    opacity={hoveredScatterId && !isHovered ? 0.45 : 0.95}
                  />
                  {(isHovered || eq.kpis.healthScore === 'critical') && (
                    <text
                      x={cx}
                      y={cy - 9}
                      textAnchor="middle"
                      className="fill-slate-800 text-[9px] font-mono font-semibold"
                    >
                      {eq.code}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="pt-2.5 mt-1 border-t border-slate-100 text-xs text-slate-600 min-h-[28px] flex items-center justify-between gap-2">
          {hoveredScatterEq ? (
            <>
              <span className="font-medium text-slate-900 truncate">
                <span className="font-mono">{hoveredScatterEq.code}</span> · {hoveredScatterEq.name}
              </span>
              <span className="font-mono tabular-nums text-[11px] text-slate-700 whitespace-nowrap shrink-0">
                MTBF: {formatNumber(hoveredScatterEq.kpis.mtbf, 0)}h | MTTR: {formatNumber(hoveredScatterEq.kpis.mttr, 1)}h
              </span>
            </>
          ) : (
            <span className="text-[11px] text-slate-500">
              نشانگر را روی هر تجهیز ببرید یا برای باز کردن پرونده کلیک کنید.
            </span>
          )}
        </div>
      </section>

      {/* 3. System / Unit KPI Breakdown Table */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              مقایسه شاخص‌های نت به تفکیک سیستم‌های دکل / واحد
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              تلفیق دسترس‌پذیری، OEE، انطباق نت پیشگیرانه و هزینه تعمیرات هر سیستم
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 pl-3">سیستم / واحد</th>
                <th className="py-2.5 px-2 text-left">تعداد</th>
                <th className="py-2.5 px-2 text-left">دسترس‌پذیری</th>
                <th className="py-2.5 px-2 text-left">OEE</th>
                <th className="py-2.5 px-2 text-left">MTBF</th>
                <th className="py-2.5 px-2 text-left">MTTR</th>
                <th className="py-2.5 px-2 text-left">انطباق PM</th>
                <th className="py-2.5 pr-2 text-left">هزینه (م‌ت)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {plantKpis.unitBreakdown.map((u) => (
                <tr
                  key={u.unit}
                  onClick={() => onSelectUnit?.(u.unit)}
                  className={`hover:bg-slate-50 transition-colors ${
                    onSelectUnit ? 'cursor-pointer' : ''
                  }`}
                >
                  <td className="py-2.5 pl-3 font-medium text-slate-900 whitespace-nowrap">
                    {u.unit}
                  </td>
                  <td className="py-2.5 px-2 text-left tabular-nums text-slate-600">
                    {formatInt(u.equipmentCount)}
                  </td>
                  <td
                    className={`py-2.5 px-2 text-left tabular-nums font-semibold ${
                      u.availability >= 95
                        ? 'text-emerald-700'
                        : u.availability >= 90
                        ? 'text-amber-700'
                        : 'text-red-700'
                    }`}
                  >
                    {formatNumber(u.availability, 1)}٪
                  </td>
                  <td className="py-2.5 px-2 text-left tabular-nums text-slate-800">
                    {formatNumber(u.oee, 1)}٪
                  </td>
                  <td className="py-2.5 px-2 text-left tabular-nums text-slate-700">
                    {formatNumber(u.mtbf, 0)} ساعت
                  </td>
                  <td className="py-2.5 px-2 text-left tabular-nums text-slate-700">
                    {formatNumber(u.mttr, 1)} ساعت
                  </td>
                  <td
                    className={`py-2.5 px-2 text-left tabular-nums font-medium ${
                      u.pmCompliance >= 90 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {formatNumber(u.pmCompliance, 0)}٪
                  </td>
                  <td className="py-2.5 pr-2 text-left tabular-nums text-slate-800">
                    {formatInt(u.totalCostM)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Failure Root-Cause Distribution */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
        <div className="mb-3">
          <h2 className="text-base font-semibold text-slate-900">
            توزیع ریشه‌ای خرابی‌ها (از سوابق تعمیرات)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            مجموع ساعات توقف اضطراری و اصلاحی بر اساس نوع عیب
          </p>
        </div>

        {plantKpis.failureCategoryBreakdown.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            هنوز گزارش خرابی (CM/EM) برای این مجموعه تجهیزات ثبت نشده است.
          </div>
        ) : (
          <div className="space-y-3 mt-4">
            {(() => {
              const maxCatHours = Math.max(
                1,
                ...plantKpis.failureCategoryBreakdown.map((c) => c.downtimeHours)
              );
              return plantKpis.failureCategoryBreakdown.map((cat) => {
                const widthPct = Math.max(4, (cat.downtimeHours / maxCatHours) * 100);
                return (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">{cat.category}</span>
                      <span className="text-slate-600 tabular-nums">
                        {formatNumber(cat.downtimeHours, 1)} ساعت · {formatInt(cat.count)} مورد
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-700 rounded-full transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        )}
      </section>
    </div>
  );
}
