import React from "react";

export const ProgressRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  colorClass?: string;
  label?: string;
}> = ({ percent, size = 76, strokeWidth = 7, colorClass = "stroke-indigo-600 dark:stroke-indigo-400", label }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${colorClass} transition-all duration-300`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">{clamped}%</span>
        {label ? <span className="text-[10px] text-slate-500 dark:text-slate-400">{label}</span> : null}
      </div>
    </div>
  );
};

export interface BarSeriesItem {
  label: string;
  value: number;
  secondaryValue?: number;
}

export const SimpleBarChart: React.FC<{
  data: BarSeriesItem[];
  primaryLabel: string;
  secondaryLabel?: string;
  formatValue?: (v: number) => string;
  height?: number;
}> = ({ data, primaryLabel, secondaryLabel, formatValue = (v) => String(v), height = 180 }) => {
  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.value, d.secondaryValue ?? 0))
  );

  return (
    <div className="w-full">
      <div className="flex items-center gap-4 mb-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600 dark:bg-indigo-400 inline-block" />
          {primaryLabel}
        </span>
        {secondaryLabel ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 dark:bg-emerald-400 inline-block" />
            {secondaryLabel}
          </span>
        ) : null}
      </div>
      <div className="flex items-end gap-2 w-full" style={{ height }}>
        {data.map((item) => {
          const h1 = Math.max(4, Math.round((item.value / maxVal) * (height - 28)));
          const h2 =
            item.secondaryValue !== undefined
              ? Math.max(4, Math.round((item.secondaryValue / maxVal) * (height - 28)))
              : 0;
          return (
            <div key={item.label} className="flex-1 flex flex-col items-center justify-end gap-1 min-w-0">
              <div className="flex items-end gap-1 w-full justify-center">
                <div
                  title={`${item.label} (${primaryLabel}): ${formatValue(item.value)}`}
                  style={{ height: h1 }}
                  className="w-3 sm:w-4 rounded-t bg-indigo-600 dark:bg-indigo-400 transition-all duration-300"
                />
                {item.secondaryValue !== undefined ? (
                  <div
                    title={`${item.label} (${secondaryLabel}): ${formatValue(item.secondaryValue)}`}
                    style={{ height: h2 }}
                    className="w-3 sm:w-4 rounded-t bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                  />
                ) : null}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-full tabular-nums">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
