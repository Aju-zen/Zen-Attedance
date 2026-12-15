import React from 'react';
import { LeaderboardEntry } from '../../types';
import { ShieldCheck, Trophy, ChevronRight, Crown } from 'lucide-react';

interface MembershipHealthCardProps {
  healthyActiveCount: number;
  expiringSoonCount: number;
  expiredCount: number;
  totalClients: number;
  topLeaders: LeaderboardEntry[];
  loadingLeaders: boolean;
  onSelectClient: (clientId: string) => void;
  onOpenExpiring: () => void;
  onOpenReports: () => void;
}

export const MembershipHealthCard: React.FC<MembershipHealthCardProps> = ({
  healthyActiveCount,
  expiringSoonCount,
  expiredCount,
  totalClients,
  topLeaders,
  loadingLeaders,
  onSelectClient,
  onOpenExpiring,
  onOpenReports,
}) => {
  const activeTotal = healthyActiveCount + expiringSoonCount;
  const activePct = totalClients > 0 ? Math.round((activeTotal / totalClients) * 100) : 0;

  // SVG donut geometry (radius = 42, circumference ~ 263.89)
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  const healthyLen = totalClients > 0 ? (healthyActiveCount / totalClients) * circumference : 0;
  const expiringLen = totalClients > 0 ? (expiringSoonCount / totalClients) * circumference : 0;
  const expiredLen = totalClients > 0 ? (expiredCount / totalClients) * circumference : 0;

  const segments = [
    {
      label: 'Active (>7d)',
      count: healthyActiveCount,
      pct: totalClients > 0 ? Math.round((healthyActiveCount / totalClients) * 100) : 0,
      colorClass: 'bg-emerald-500',
      stroke: '#10b981',
      length: healthyLen,
      offset: 0,
    },
    {
      label: 'Expiring (≤7d)',
      count: expiringSoonCount,
      pct: totalClients > 0 ? Math.round((expiringSoonCount / totalClients) * 100) : 0,
      colorClass: 'bg-amber-500',
      stroke: '#f59e0b',
      length: expiringLen,
      offset: -healthyLen,
    },
    {
      label: 'Expired',
      count: expiredCount,
      pct: totalClients > 0 ? Math.round((expiredCount / totalClients) * 100) : 0,
      colorClass: 'bg-rose-500',
      stroke: '#f43f5e',
      length: expiredLen,
      offset: -(healthyLen + expiringLen),
    },
  ];

  const rankBadgeStyle = (rank: number) => {
    if (rank === 1) {
      return 'bg-amber-500/15 text-amber-600 ring-1 ring-amber-500/30 dark:text-amber-400';
    }
    if (rank === 2) {
      return 'bg-zinc-200/80 text-zinc-700 ring-1 ring-zinc-300 dark:bg-zinc-700/60 dark:text-zinc-200 dark:ring-zinc-600';
    }
    return 'bg-orange-500/15 text-orange-700 ring-1 ring-orange-500/30 dark:text-orange-400';
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Membership Health Breakdown */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white tracking-tight">
                Membership Health
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenExpiring}
            className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
          >
            8–30d Queue <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row items-center gap-6">
          {/* Donut Ring */}
          <div className="relative h-28 w-28 shrink-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke="currentColor"
                strokeWidth="10"
                className="text-zinc-100 dark:text-zinc-800"
              />
              {totalClients > 0 &&
                segments.map(
                  seg =>
                    seg.length > 0 && (
                      <circle
                        key={seg.label}
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="transparent"
                        stroke={seg.stroke}
                        strokeWidth="10"
                        strokeDasharray={`${seg.length} ${circumference}`}
                        strokeDashoffset={seg.offset}
                        strokeLinecap="butt"
                        className="transition-all duration-500"
                      />
                    )
                )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums leading-none">
                {activePct}%
              </span>
              <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 mt-1 uppercase tracking-wider">
                Active
              </span>
            </div>
          </div>

          {/* Breakdown Rows */}
          <div className="w-full flex-1 space-y-2.5">
            {segments.map(seg => (
              <div key={seg.label} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${seg.colorClass}`} />
                  <span className="font-medium text-zinc-700 dark:text-zinc-300">
                    {seg.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="font-semibold text-zinc-900 dark:text-white">
                    {seg.count}
                  </span>
                  <span className="w-9 text-right text-zinc-400 dark:text-zinc-500">
                    {seg.pct}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Monthly Top Regulars */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90 flex-1">
        <div className="flex items-center justify-between pb-3.5 border-b border-zinc-100 dark:border-zinc-800/80">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Trophy className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white tracking-tight">
                Monthly Top Regulars
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenReports}
            className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
          >
            Leaderboard <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-3.5 space-y-2">
          {loadingLeaders ? (
            <div className="flex py-6 items-center justify-center">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
            </div>
          ) : topLeaders.length > 0 ? (
            topLeaders.map(leader => (
              <button
                key={leader.clientId}
                type="button"
                onClick={() => onSelectClient(leader.clientId)}
                className="group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${rankBadgeStyle(
                      leader.rank
                    )}`}
                  >
                    {leader.rank === 1 ? <Crown className="h-3.5 w-3.5" /> : `#${leader.rank}`}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-zinc-800 group-hover:text-emerald-600 dark:text-zinc-100 dark:group-hover:text-emerald-400 transition-colors">
                      {leader.name}
                    </p>
                    <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
                      {leader.membershipNumber ? `#${leader.membershipNumber}` : 'Member'}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 tabular-nums">
                  {leader.presentDays}d
                </span>
              </button>
            ))
          ) : (
            <p className="py-5 text-center text-xs text-zinc-400 dark:text-zinc-500">
              Attendance rankings for this month will appear once check-ins are logged.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
