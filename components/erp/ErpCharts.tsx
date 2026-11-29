import * as React from 'react';

const { useState } = React;

export interface ChartSeriesPoint {
  label: string;
  a: number;
  b: number;
  c?: number;
}

interface AcademicOverviewChartProps {
  title: string;
  seriesLabels: { a: string; b: string; c?: string };
  dataByPeriod: {
    year: ChartSeriesPoint[];
    month: ChartSeriesPoint[];
    lastYear: ChartSeriesPoint[];
  };
  lang: 'bn' | 'en';
}

export const AcademicOverviewChart: React.FC<AcademicOverviewChartProps> = ({
  title,
  seriesLabels,
  dataByPeriod,
  lang,
}) => {
  const [period, setPeriod] = useState<'year' | 'month' | 'lastYear'>('year');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = dataByPeriod[period];
  const width = 640;
  const height = 220;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allVals = points.flatMap((p) => [p.a, p.b, ...(p.c !== undefined ? [p.c] : [])]);
  const maxVal = Math.max(10, ...allVals);
  const niceMax = Math.ceil(maxVal * 1.15);

  const getX = (idx: number) =>
    points.length <= 1 ? padL + plotW / 2 : padL + (idx / (points.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - (val / niceMax) * plotH;

  const buildPath = (vals: number[]) =>
    vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(v).toFixed(1)}`).join(' ');

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(niceMax * r));

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">{title}</h3>
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {(
            [
              { id: 'year', label: lang === 'bn' ? 'এই বছর' : 'This Year' },
              { id: 'month', label: lang === 'bn' ? 'এই মাস' : 'This Month' },
              { id: 'lastYear', label: lang === 'bn' ? 'গত বছর' : 'Last Year' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setPeriod(btn.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                period === btn.id
                  ? 'bg-[#0066FF] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" />
          {seriesLabels.a}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
          {seriesLabels.b}
        </span>
        {seriesLabels.c && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#8B5CF6]" />
            {seriesLabels.c}
          </span>
        )}
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52 min-w-[440px]">
          {ticks.map((tk) => {
            const y = getY(tk);
            return (
              <g key={tk}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-semibold tabular-nums"
                >
                  {tk >= 1000 ? `${(tk / 1000).toFixed(1)}k` : tk}
                </text>
              </g>
            );
          })}

          <path d={buildPath(points.map((p) => p.a))} fill="none" stroke="#2563EB" strokeWidth={2.4} />
          <path d={buildPath(points.map((p) => p.b))} fill="none" stroke="#10B981" strokeWidth={2.4} />
          {seriesLabels.c && (
            <path d={buildPath(points.map((p) => p.c ?? 0))} fill="none" stroke="#8B5CF6" strokeWidth={2.2} />
          )}

          {points.map((p, idx) => {
            const cx = getX(idx);
            const active = hoverIdx === idx;
            return (
              <g
                key={p.label}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                className="cursor-pointer"
              >
                {active && (
                  <line
                    x1={cx}
                    y1={padT}
                    x2={cx}
                    y2={height - padB}
                    stroke="#0066FF"
                    strokeOpacity={0.25}
                    strokeWidth={1.5}
                  />
                )}
                <circle cx={cx} cy={getY(p.a)} r={active ? 4.5 : 3} fill="#2563EB" stroke="#fff" strokeWidth={1.5} />
                <circle cx={cx} cy={getY(p.b)} r={active ? 4.5 : 3} fill="#10B981" stroke="#fff" strokeWidth={1.5} />
                {seriesLabels.c && (
                  <circle
                    cx={cx}
                    cy={getY(p.c ?? 0)}
                    r={active ? 4.5 : 3}
                    fill="#8B5CF6"
                    stroke="#fff"
                    strokeWidth={1.5}
                  />
                )}
                <text
                  x={cx}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[10px] font-semibold"
                >
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>

        {hoverIdx !== null && points[hoverIdx] && (
          <div className="mt-1 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 tabular-nums">
            <span className="font-bold text-slate-900 dark:text-white">{points[hoverIdx].label}</span>
            <span className="text-[#2563EB]">{seriesLabels.a}: {points[hoverIdx].a.toLocaleString()}</span>
            <span className="text-[#10B981]">{seriesLabels.b}: {points[hoverIdx].b.toLocaleString()}</span>
            {seriesLabels.c && points[hoverIdx].c !== undefined && (
              <span className="text-[#8B5CF6]">{seriesLabels.c}: {points[hoverIdx].c?.toLocaleString()}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface GrowthDonutChartProps {
  percentage: number;
  centerLabel: string;
  deltaText: string;
  subText: string;
  primaryColor?: string;
  secondaryColor?: string;
}

export const GrowthDonutChart: React.FC<GrowthDonutChartProps> = ({
  percentage,
  centerLabel,
  deltaText,
  subText,
  primaryColor = '#10B981',
  secondaryColor = '#0066FF',
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const r = 54;
  const c = 2 * Math.PI * r;
  const primaryLen = (clamped / 100) * c;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col items-center justify-center text-center">
      <div className="relative w-36 h-36 flex items-center justify-center">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={r}
            fill="none"
            stroke={secondaryColor}
            strokeOpacity={0.2}
            strokeWidth={16}
          />
          <circle
            cx="70"
            cy="70"
            r={r}
            fill="none"
            stroke={secondaryColor}
            strokeWidth={16}
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={0}
            strokeLinecap="butt"
          />
          <circle
            cx="70"
            cy="70"
            r={r}
            fill="none"
            stroke={primaryColor}
            strokeWidth={16}
            strokeDasharray={`${primaryLen} ${c - primaryLen}`}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">{clamped}%</span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight max-w-[82px]">
            {centerLabel}
          </span>
        </div>
      </div>
      <p className="mt-3 text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{deltaText}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subText}</p>
    </div>
  );
};

export interface GroupedBarItem {
  label: string;
  primary: number;
  secondary?: number;
}

interface FinancialBarChartProps {
  title: string;
  primaryLabel: string;
  secondaryLabel?: string;
  items: GroupedBarItem[];
  unitPrefix?: string;
}

export const FinancialBarChart: React.FC<FinancialBarChartProps> = ({
  title,
  primaryLabel,
  secondaryLabel,
  items,
  unitPrefix = '৳',
}) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const maxVal = Math.max(100, ...items.flatMap((i) => [i.primary, i.secondary ?? 0]));

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
        <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#0066FF]" />
            {primaryLabel}
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]" />
              {secondaryLabel}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 items-end h-44 pt-4">
        {items.map((item, idx) => {
          const h1 = Math.max(4, Math.round((item.primary / maxVal) * 100));
          const h2 = item.secondary !== undefined ? Math.max(4, Math.round((item.secondary / maxVal) * 100)) : 0;
          return (
            <div
              key={item.label}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              className="flex flex-col items-center h-full justify-end gap-2 group cursor-pointer"
            >
              <div className="w-full flex items-end justify-center gap-1.5 h-32">
                <div
                  style={{ height: `${h1}%` }}
                  className="w-5 sm:w-6 rounded-t-md bg-[#0066FF] group-hover:bg-blue-700 transition-all"
                  title={`${primaryLabel}: ${unitPrefix}${item.primary.toLocaleString()}`}
                />
                {item.secondary !== undefined && (
                  <div
                    style={{ height: `${h2}%` }}
                    className="w-5 sm:w-6 rounded-t-md bg-[#F59E0B] group-hover:bg-amber-600 transition-all"
                    title={`${secondaryLabel}: ${unitPrefix}${item.secondary.toLocaleString()}`}
                  />
                )}
              </div>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate max-w-full">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {activeIdx !== null && items[activeIdx] && (
        <div className="mt-3 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 flex flex-wrap gap-4 tabular-nums">
          <span className="font-bold">{items[activeIdx].label}</span>
          <span className="text-[#0066FF]">
            {primaryLabel}: {unitPrefix}
            {items[activeIdx].primary.toLocaleString()}
          </span>
          {items[activeIdx].secondary !== undefined && secondaryLabel && (
            <span className="text-amber-600 dark:text-amber-400">
              {secondaryLabel}: {unitPrefix}
              {items[activeIdx].secondary?.toLocaleString()}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
