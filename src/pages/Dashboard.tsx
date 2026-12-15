import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { db } from '../services/db';
import { Attendance, LeaderboardEntry } from '../types';
import { ClientFormModal } from '../components/ClientFormModal';
import {
  AttendanceTrendCard,
  DailyAttendancePoint,
} from '../components/dashboard/AttendanceTrendCard';
import { MembershipHealthCard } from '../components/dashboard/MembershipHealthCard';
import {
  Users,
  UserCheck,
  Smartphone,
  AlertTriangle,
  ChevronRight,
  Plus,
  CalendarCheck,
  Clock,
  CheckCircle2,
  ArrowUpRight,
  Phone,
} from 'lucide-react';

const formatLocalDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const parseLocalDate = (dateStr: string): Date => {
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return new Date(
      parseInt(parts[0], 10),
      parseInt(parts[1], 10) - 1,
      parseInt(parts[2], 10)
    );
  }
  return new Date(dateStr);
};

const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatCheckInTime = (isoStr?: string): string => {
  if (!isoStr) return 'Today';
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return 'Today';
  return parsed.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const Dashboard: React.FC = () => {
  const { clients, attendance, selectedDate, settings, setActivePage } = useApp();

  const [rangeLogs, setRangeLogs] = useState<Attendance[]>([]);
  const [loadingTrends, setLoadingTrends] = useState(true);
  const [topLeaders, setTopLeaders] = useState<LeaderboardEntry[]>([]);
  const [loadingLeaders, setLoadingLeaders] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const todayStr = formatLocalDate(today);
  const fourteenDaysAgoStr = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() - 13);
    return formatLocalDate(d);
  }, [today]);

  const sevenDaysFromNowStr = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + 7);
    return formatLocalDate(d);
  }, [today]);

  const formattedTodayHeader = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, []);

  // Fetch 14-day attendance logs & monthly top 3 leaderboard
  useEffect(() => {
    let cancelled = false;

    const loadDashboardInsights = async () => {
      setLoadingTrends(true);
      setLoadingLeaders(true);

      const [rangeResult, leaderResult] = await Promise.allSettled([
        db.getAttendanceRange(fourteenDaysAgoStr, todayStr),
        db.getLeaderboard(),
      ]);

      if (cancelled) return;

      if (rangeResult.status === 'fulfilled') {
        setRangeLogs(rangeResult.value);
      } else {
        // Graceful fallback to context attendance if viewing today
        setRangeLogs(selectedDate === todayStr ? attendance : []);
      }
      setLoadingTrends(false);

      if (leaderResult.status === 'fulfilled') {
        setTopLeaders(leaderResult.value.top10.slice(0, 3));
      } else {
        setTopLeaders([]);
      }
      setLoadingLeaders(false);
    };

    loadDashboardInsights();

    return () => {
      cancelled = true;
    };
  }, [clients, attendance, selectedDate, todayStr, fourteenDaysAgoStr]);

  // Merge context attendance when selectedDate === todayStr so live marks reflect instantly
  const effectiveLogs = useMemo(() => {
    if (selectedDate !== todayStr) return rangeLogs;
    const withoutToday = rangeLogs.filter(log => log.date !== todayStr);
    const todayFromContext = attendance.filter(log => log.date === todayStr);
    return todayFromContext.length > 0 ? [...withoutToday, ...todayFromContext] : rangeLogs;
  }, [rangeLogs, attendance, selectedDate, todayStr]);

  // Membership breakdown calculations
  const totalClients = clients.length;
  const expiredClientsCount = clients.filter(c => c.status === 'Expired').length;
  const activeClientsCount = totalClients - expiredClientsCount;
  const activeRatePct =
    totalClients > 0 ? Math.round((activeClientsCount / totalClients) * 100) : 0;

  const quickExpiring = useMemo(() => {
    return clients
      .filter(c => {
        if (!c.membership_end || c.status === 'Expired') return false;
        return c.membership_end >= todayStr && c.membership_end <= sevenDaysFromNowStr;
      })
      .sort((a, b) => a.membership_end.localeCompare(b.membership_end));
  }, [clients, todayStr, sevenDaysFromNowStr]);

  const expiringTodayCount = useMemo(
    () => quickExpiring.filter(c => c.membership_end === todayStr).length,
    [quickExpiring, todayStr]
  );

  const healthyActiveCount = Math.max(0, activeClientsCount - quickExpiring.length);

  // Today's attendance calculations
  const todayPresentLogs = useMemo(() => {
    return effectiveLogs
      .filter(a => a.status === 'Present' && a.date === todayStr)
      .sort((a, b) => (b.marked_at || '').localeCompare(a.marked_at || ''));
  }, [effectiveLogs, todayStr]);

  const presentToday = todayPresentLogs.length;
  const selfCheckInToday = todayPresentLogs.filter(a => Boolean(a.device_fingerprint)).length;
  const manualCheckInToday = presentToday - selfCheckInToday;
  const selfCheckInPct =
    presentToday > 0 ? Math.round((selfCheckInToday / presentToday) * 100) : 0;
  const turnoutPct =
    activeClientsCount > 0 ? Math.round((presentToday / activeClientsCount) * 100) : 0;

  // Build 14-day series for AttendanceTrendCard
  const trendSeries: DailyAttendancePoint[] = useMemo(() => {
    const byDate = new Map<string, { present: number; self: number }>();
    effectiveLogs.forEach(log => {
      if (log.status !== 'Present') return;
      const entry = byDate.get(log.date) || { present: 0, self: 0 };
      entry.present += 1;
      if (log.device_fingerprint) entry.self += 1;
      byDate.set(log.date, entry);
    });

    const points: DailyAttendancePoint[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = formatLocalDate(d);
      const stats = byDate.get(dateStr) || { present: 0, self: 0 };
      const rate =
        activeClientsCount > 0
          ? Math.round((stats.present / activeClientsCount) * 100)
          : 0;

      points.push({
        date: dateStr,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
        isSunday: d.getDay() === 0,
        isToday: dateStr === todayStr,
        present: stats.present,
        selfCheckIn: stats.self,
        manualCheckIn: stats.present - stats.self,
        rate,
      });
    }
    return points;
  }, [effectiveLogs, today, todayStr, activeClientsCount]);

  // 7-day average comparison for Present Today KPI
  const sevenDayAvg = useMemo(() => {
    const prevSeven = trendSeries
      .slice(-8, -1)
      .filter(d => !(d.isSunday && d.present === 0));
    if (prevSeven.length === 0) return 0;
    return Math.round(
      prevSeven.reduce((sum, d) => sum + d.present, 0) / prevSeven.length
    );
  }, [trendSeries]);

  const deltaVsAvg = presentToday - sevenDayAvg;

  // Client lookup map for live check-in feed
  const clientById = useMemo(() => {
    const map = new Map<string, (typeof clients)[number]>();
    clients.forEach(c => map.set(c.id, c));
    return map;
  }, [clients]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Executive Header */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/10" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {settings.useSupabase ? 'Live Sync' : 'Offline Mode'}
              </span>
              <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500">
                {formattedTodayHeader}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
              {getGreeting()}
              {settings.gymName ? `, ${settings.gymName}` : ''}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Here&apos;s your live studio pulse, member attendance, and upcoming renewals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Add Member
            </button>
            <button
              type="button"
              onClick={() => setActivePage('attendance')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-500 active:scale-[0.99] transition-all cursor-pointer"
            >
              <CalendarCheck className="h-4 w-4" />
              Mark Attendance
              <ArrowUpRight className="h-4 w-4 opacity-80" />
            </button>
          </div>
        </div>
      </div>

      {/* KPI Bento Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Active Members */}
        <button
          type="button"
          onClick={() => setActivePage('clients')}
          className="group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-emerald-300/70 dark:border-zinc-800 dark:bg-zinc-900/90 dark:hover:border-emerald-500/40 cursor-pointer"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Active Members
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums">
                  {activeClientsCount}
                </span>
                <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500 tabular-nums">
                  / {totalClients} total
                </span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 group-hover:scale-105 transition-transform">
              <Users className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div
                style={{ width: `${activeRatePct}%` }}
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {activeRatePct}% active roster
              </span>
              <span className="text-zinc-400 dark:text-zinc-500 tabular-nums">
                {expiredClientsCount} expired
              </span>
            </div>
          </div>
        </button>

        {/* KPI 2: Present Today */}
        <button
          type="button"
          onClick={() => setActivePage('attendance')}
          className="group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-emerald-300/70 dark:border-zinc-800 dark:bg-zinc-900/90 dark:hover:border-emerald-500/40 cursor-pointer"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Present Today
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums">
                  {presentToday}
                </span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {turnoutPct}% turnout
                </span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 group-hover:scale-105 transition-transform">
              <UserCheck className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div
                style={{ width: `${Math.min(100, turnoutPct)}%` }}
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span
                className={`font-semibold tabular-nums ${
                  deltaVsAvg >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {deltaVsAvg > 0
                  ? `+${deltaVsAvg} vs 7d avg`
                  : deltaVsAvg < 0
                  ? `${deltaVsAvg} vs 7d avg`
                  : 'On par with 7d avg'}
              </span>
              <span className="text-zinc-400 dark:text-zinc-500 tabular-nums">
                avg {sevenDayAvg}/day
              </span>
            </div>
          </div>
        </button>

        {/* KPI 3: Self Check-In Today */}
        <button
          type="button"
          onClick={() => setActivePage('attendance')}
          className="group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-indigo-300/70 dark:border-zinc-800 dark:bg-zinc-900/90 dark:hover:border-indigo-500/40 cursor-pointer"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Self Check-In Today
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums">
                  {selfCheckInToday}
                </span>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {selfCheckInPct}% mobile
                </span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400 group-hover:scale-105 transition-transform">
              <Smartphone className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div
                style={{ width: `${selfCheckInPct}%` }}
                className="h-full rounded-full bg-indigo-500 transition-all duration-500"
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {selfCheckInToday} device verified
              </span>
              <span className="text-zinc-400 dark:text-zinc-500 tabular-nums">
                {manualCheckInToday} desk
              </span>
            </div>
          </div>
        </button>

        {/* KPI 4: Expiring 7 Days */}
        <button
          type="button"
          onClick={() => setActivePage('expiring')}
          className={`group relative overflow-hidden rounded-2xl border bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-zinc-900/90 cursor-pointer ${
            expiringTodayCount > 0
              ? 'border-rose-200/90 hover:border-rose-300 dark:border-rose-500/25 dark:hover:border-rose-500/50'
              : 'border-zinc-200/80 hover:border-amber-300/70 dark:border-zinc-800 dark:hover:border-amber-500/40'
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Expiring in 7 Days
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums">
                  {quickExpiring.length}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    expiringTodayCount > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {expiringTodayCount > 0
                    ? `${expiringTodayCount} due today`
                    : 'Next 7 days'}
                </span>
              </div>
            </div>
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl group-hover:scale-105 transition-transform ${
                expiringTodayCount > 0
                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'
                  : 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div
                style={{
                  width: `${
                    activeClientsCount > 0
                      ? Math.min(100, Math.round((quickExpiring.length / activeClientsCount) * 100))
                      : 0
                  }%`,
                }}
                className={`h-full rounded-full transition-all duration-500 ${
                  expiringTodayCount > 0 ? 'bg-rose-500' : 'bg-amber-500'
                }`}
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                {quickExpiring.length > 0 ? 'Renewal follow-up' : 'All clear this week'}
              </span>
              <span className="text-zinc-400 dark:text-zinc-500 inline-flex items-center gap-0.5">
                8–30d <ChevronRight className="h-3 w-3" />
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Analytics Row: Attendance Trend + Membership Health & Top Regulars */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <AttendanceTrendCard
            series={trendSeries}
            activeMembersCount={activeClientsCount}
            loading={loadingTrends}
            onOpenAttendance={() => setActivePage('attendance')}
          />
        </div>
        <div className="lg:col-span-5">
          <MembershipHealthCard
            healthyActiveCount={healthyActiveCount}
            expiringSoonCount={quickExpiring.length}
            expiredCount={expiredClientsCount}
            totalClients={totalClients}
            topLeaders={topLeaders}
            loadingLeaders={loadingLeaders}
            onSelectClient={id => setActivePage('client-detail', id)}
            onOpenExpiring={() => setActivePage('expiring')}
            onOpenReports={() => setActivePage('reports')}
          />
        </div>
      </div>

      {/* Operations Row: Priority Renewals + Live Today Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Expiring This Week */}
        <div className="lg:col-span-6 rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-white tracking-tight">
                  Priority Renewals
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Memberships expiring within 7 days
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 tabular-nums">
                {quickExpiring.length}
              </span>
              <button
                type="button"
                onClick={() => setActivePage('expiring')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                8–30d <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex-1 max-h-[340px] overflow-y-auto pr-1 divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {quickExpiring.length > 0 ? (
              quickExpiring.map(client => {
                const end = parseLocalDate(client.membership_end);
                const diffTime = end.getTime() - today.getTime();
                const daysRemaining = Math.max(
                  0,
                  Math.round(diffTime / (1000 * 60 * 60 * 24))
                );

                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => setActivePage('client-detail', client.id)}
                    className="group flex w-full items-center justify-between gap-3 py-3 px-2 -mx-2 rounded-xl text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          daysRemaining === 0
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400'
                        }`}
                      >
                        {getInitials(client.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate text-sm font-semibold text-zinc-800 group-hover:text-emerald-600 dark:text-zinc-100 dark:group-hover:text-emerald-400 transition-colors">
                            {client.name}
                          </h3>
                          {client.membership_number && (
                            <span className="shrink-0 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                              #{client.membership_number}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                          <Phone className="h-3 w-3" />
                          {client.phone || 'No phone on file'}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          daysRemaining === 0
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                        }`}
                      >
                        {daysRemaining === 0
                          ? 'Expires Today'
                          : `${daysRemaining} ${daysRemaining === 1 ? 'Day' : 'Days'} Left`}
                      </span>
                      <p className="mt-1 text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums">
                        {client.membership_end}
                      </p>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 mb-3">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                  No expiring memberships this week
                </p>
                <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
                  All active plans have more than 7 days remaining.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Today's Live Check-In Feed */}
        <div className="lg:col-span-6 rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <UserCheck className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-white tracking-tight">
                  Today&apos;s Check-In Activity
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Most recent members checked in today
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 tabular-nums">
                {presentToday}
              </span>
              <button
                type="button"
                onClick={() => setActivePage('attendance')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                Open Logs <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex-1 max-h-[340px] overflow-y-auto pr-1 divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {todayPresentLogs.length > 0 ? (
              todayPresentLogs.slice(0, 12).map(record => {
                const member = clientById.get(record.client_id);
                const memberName = member?.name || 'Member';
                const isSelf = Boolean(record.device_fingerprint);

                return (
                  <button
                    key={record.id}
                    type="button"
                    onClick={() => member && setActivePage('client-detail', member.id)}
                    className="group flex w-full items-center justify-between gap-3 py-3 px-2 -mx-2 rounded-xl text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isSelf
                            ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                        }`}
                      >
                        {getInitials(memberName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate text-sm font-semibold text-zinc-800 group-hover:text-emerald-600 dark:text-zinc-100 dark:group-hover:text-emerald-400 transition-colors">
                            {memberName}
                          </h3>
                          {member?.membership_number && (
                            <span className="shrink-0 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                              #{member.membership_number}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500 tabular-nums">
                          {formatCheckInTime(record.marked_at)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        isSelf
                          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                      }`}
                    >
                      {isSelf ? (
                        <>
                          <Smartphone className="h-3 w-3" />
                          Self Check-In
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3 w-3" />
                          Desk
                        </>
                      )}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500 mb-3">
                  <CalendarCheck className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                  No check-ins logged today yet
                </p>
                <button
                  type="button"
                  onClick={() => setActivePage('attendance')}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer"
                >
                  Mark First Attendance
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add New Member Modal */}
      <ClientFormModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        clientId={null}
      />
    </div>
  );
};
