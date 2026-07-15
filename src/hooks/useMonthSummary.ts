import { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../contexts/AuthContext';

export interface DayStat {
  dateStr: string;
  total: number;
  completed: number;
  pct: number;
}

export interface MonthSummary {
  days: DayStat[];
  totalTasks: number;
  completedTasks: number;
  completionPct: number;
  bestDay: DayStat | null;
  worstDay: DayStat | null;
  loading: boolean;
}

// Tiny date-fns replacements to avoid import issues
function getDaysBetween(start: Date, end: Date): Date[] {
  const days: Date[] = [];
  const cur = new Date(start);
  while (cur <= end) {
    days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

export const useMonthSummary = (year: number, month: number): MonthSummary => {
  const { user } = useAuth();
  const [days, setDays] = useState<DayStat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);

    const fetchMonth = async () => {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month - 1, new Date(year, month, 0).getDate());
      const allDays = getDaysBetween(startDate, endDate);
      
      const startStr = format(startDate, 'yyyy-MM-dd');
      const endStr = format(endDate, 'yyyy-MM-dd');

      const { data } = await supabase
        .from('tasks')
        .select('date_str, completed')
        .eq('user_id', user.id)
        .gte('date_str', startStr)
        .lte('date_str', endStr);

      const tasks = data || [];

      const stats: DayStat[] = [];

      for (const day of allDays) {
        const dateStr = format(day, 'yyyy-MM-dd');
        const dayTasks = tasks.filter(t => t.date_str === dateStr);
        const total = dayTasks.length;
        const completed = dayTasks.filter(t => t.completed).length;
        
        stats.push({
          dateStr,
          total,
          completed,
          pct: total > 0 ? Math.round((completed / total) * 100) : -1,
        });
      }

      setDays(stats);
      setLoading(false);
    };

    fetchMonth();
  }, [user, year, month]);

  const activeDays = days.filter((d) => d.total > 0);
  const totalTasks = days.reduce((s, d) => s + d.total, 0);
  const completedTasks = days.reduce((s, d) => s + d.completed, 0);
  const completionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const bestDay =
    activeDays.length > 0
      ? activeDays.reduce((best, d) => (d.pct >= best.pct ? d : best), activeDays[0])
      : null;

  const worstDay =
    activeDays.length > 0
      ? activeDays.reduce((worst, d) => (d.pct <= worst.pct ? d : worst), activeDays[0])
      : null;

  return { days, totalTasks, completedTasks, completionPct, bestDay, worstDay, loading };
};

// Standalone helper used by CalendarView
export const format = (date: Date, fmt: string): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return fmt
    .replace('yyyy', String(date.getFullYear()))
    .replace('MM', pad(date.getMonth() + 1))
    .replace('dd', pad(date.getDate()));
};
