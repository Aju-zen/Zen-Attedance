import React, { useState } from 'react';
import { Activity, TrendingUp, Smartphone, UserCheck } from 'lucide-react';

export interface DailyAttendancePoint {
  date: string;
  label: string;
  weekday: string;
  isSunday: boolean;
  isToday: boolean;
  present: number;
  selfCheckIn: number;
  manualCheckIn: number;
  rate: number;
}

interface AttendanceTrendCardProps {
  series: DailyAttendancePoint[];
  activeMembersCount: number;
  loading: boolean;
  onOpenAttendance: () => void;
}

export const AttendanceTrendCard: React.FC<AttendanceTrendCardProps> = ({
  series,
  activeMembersCount,
  loading,
  onOpenAttendance,
}) => {
  const [range, setRange] = useState<7 | 14>(14);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const visibleSeries = range === 7 ? series.slice(-7) : series;

  // Exclude Sundays with 0 check-ins from average so rest days don't skew the gym average
  const workingDays = visibleSeries.filter(d => !(d.isSunday && d.present === 0));
  const avgAttendance =
    workingDays.length > 0
      ? Math.round(workingDays.reduce((sum, d) => sum + d.present, 0) / workingDays.length)
      : 0;

  const peakDay = visibleSeries.reduce<DailyAttendancePoint | null>(
    (best, curr) => (!best || curr.present > best.present ? curr : best),
    null
  );

  const todayPoint = visibleSeries[visibleSeries.length - 1];
  const rawMax = Math.max(...visibleSeries.map(d => d.present), 4);
  const chartMax = Math.ceil(rawMax * 1.15);

  const hoveredPoint =
    visibleSeries.find(d => d.date === hoveredDate) || null;

  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90 flex flex-col justify-between">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Activity className="h-4 w-4" />
            </span>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white tracking-tight">
              Attendance Pulse
            </h2>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Daily check-in volume &amp; self check-in adoption over the last {range} days
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800/80">
            {([7, 14] as const).map(days => (
              <button
                key={days}
                type="button"
                onClick={() => setRange(days)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  range === days
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-white'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                {days}D
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onOpenAttendance}
            className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Full Log
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3 py-4">
        <div className="rounded-xl bg-zinc-50/90 px-3.5 py-2.5 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800/60">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {range}D Daily Avg
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
              {avgAttendance}
            </span>
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
              / {activeMembersCount} active
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-zinc-50/90 px-3.5 py-2.5 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800/60">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Peak Turnout
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
              {peakDay ? peakDay.present : 0}
            </span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
              {peakDay && peakDay.present > 0 ? peakDay.label : '—'}
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-zinc-50/90 px-3.5 py-2.5 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800/60">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Today&apos;s Rate
          </span>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
              {todayPoint ? todayPoint.rate : 0}%
            </span>
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
          </div>
        </div>
      </div>

      {/* Hover Inspection Banner */}
      <div className="mb-3 flex min-h-[28px] items-center justify-between rounded-lg bg-zinc-50/70 px-3 py-1 text-xs dark:bg-zinc-800/30">
        {hoveredPoint ? (
          <>
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
              {hoveredPoint.weekday}, {hoveredPoint.label}
              {hoveredPoint.isToday ? ' (Today)' : ''}
            </span>
            <div className="flex items-center gap-3 tabular-nums">
              <span className="font-semibold text-zinc-900 dark:text-white">
                {hoveredPoint.present} present ({hoveredPoint.rate}%)
              </span>
              <span className="hidden sm:inline text-emerald-600 dark:text-emerald-400">
                {hoveredPoint.manualCheckIn} desk
              </span>
              <span className="hidden sm:inline text-indigo-600 dark:text-indigo-400">
                {hoveredPoint.selfCheckIn} self
              </span>
            </div>
          </>
        ) : (
          <span className="text-zinc-400 dark:text-zinc-500">
            Hover any bar to inspect daily desk vs. self check-in breakdown
          </span>
        )}
      </div>

      {/* Bar Chart Area */}
      <div className="relative pt-2">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          </div>
        ) : (
          <div className="relative h-52 flex flex-col justify-end">
            {/* Horizontal grid lines */}
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between">
              {[chartMax, Math.round(chartMax / 2), 0].map((tick, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-6 text-right text-[10px] font-medium text-zinc-400 dark:text-zinc-500 tabular-nums">
                    {tick}
                  </span>
                  <div className="flex-1 border-b border-dashed border-zinc-200/80 dark:border-zinc-800" />
                </div>
              ))}
            </div>

            {/* Bars */}
            <div className="relative z-10 flex h-full items-end gap-1.5 sm:gap-2 pl-8">
              {visibleSeries.map(point => {
                const totalHeightPct =
                  chartMax > 0 ? Math.min(100, (point.present / chartMax) * 100) : 0;
                const selfRatio =
                  point.present > 0 ? (point.selfCheckIn / point.present) * 100 : 0;
                const manualRatio = 100 - selfRatio;
                const isHovered = hoveredDate === point.date;

                return (
                  <button
                    key={point.date}
                    type="button"
                    onMouseEnter={() => setHoveredDate(point.date)}
                    onMouseLeave={() => setHoveredDate(null)}
                    onFocus={() => setHoveredDate(point.date)}
                    onBlur={() => setHoveredDate(null)}
                    className="group flex-1 flex flex-col items-center h-full justify-end focus:outline-none cursor-pointer"
                    aria-label={`${point.label}: ${point.present} present`}
                  >
                    <div className="relative w-full flex-1 flex items-end justify-center pb-1">
                      {/* Hover column guide */}
                      <div
                        className={`absolute inset-y-0 w-full rounded-lg transition-colors ${
                          isHovered ? 'bg-zinc-100/80 dark:bg-zinc-800/50' : ''
                        }`}
                      />

                      {point.present > 0 ? (
                        <div
                          style={{ height: `${Math.max(totalHeightPct, 6)}%` }}
                          className={`relative z-10 w-full max-w-[26px] rounded-t-lg overflow-hidden flex flex-col justify-end transition-all duration-300 ${
                            point.isToday
                              ? 'ring-2 ring-emerald-500/40 ring-offset-1 ring-offset-white dark:ring-offset-zinc-900'
                              : ''
                          } ${isHovered ? 'scale-y-[1.03] brightness-105' : ''}`}
                        >
                          {point.selfCheckIn > 0 && (
                            <div
                              style={{ height: `${selfRatio}%` }}
                              className="w-full bg-indigo-500 dark:bg-indigo-400 transition-all"
                            />
                          )}
                          {point.manualCheckIn > 0 && (
                            <div
                              style={{ height: `${manualRatio}%` }}
                              className="w-full bg-emerald-500 dark:bg-emerald-400 transition-all"
                            />
                          )}
                        </div>
                      ) : (
                        <div className="relative z-10 h-1 w-full max-w-[22px] rounded-full bg-zinc-200 dark:bg-zinc-800" />
                      )}
                    </div>

                    {/* X-axis label */}
                    <div className="h-6 flex flex-col items-center justify-center">
                      <span
                        className={`text-[10px] leading-none tabular-nums ${
                          point.isToday
                            ? 'font-bold text-emerald-600 dark:text-emerald-400'
                            : point.isSunday
                            ? 'font-medium text-zinc-400/80 dark:text-zinc-600'
                            : 'font-medium text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {range === 7 ? point.weekday : point.label.split(' ')[1]}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Desk Marked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Smartphone className="h-3.5 w-3.5 text-indigo-500" />
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            Self Check-In
          </span>
        </div>
        <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
          Sundays with 0 visits excluded from avg
        </span>
      </div>
    </div>
  );
};
