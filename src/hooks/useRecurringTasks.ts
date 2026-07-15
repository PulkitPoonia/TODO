import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../contexts/AuthContext';

export interface RecurringTask {
  id: string;
  title: string;
  order: number;
  createdAt: number;
}

export const useRecurringTasks = () => {
  const { user } = useAuth();
  const [recurringTasks, setRecurringTasks] = useState<RecurringTask[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecurringTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('recurring_tasks')
      .select('*')
      .eq('user_id', user.id)
      .order('order_index', { ascending: true });

    if (!error && data) {
      setRecurringTasks(
        data.map((d: any) => ({
          id: d.id,
          title: d.title,
          order: d.order_index,
          createdAt: Number(d.created_at),
        }))
      );
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchRecurringTasks();
  }, [fetchRecurringTasks]);

  const addRecurringTask = useCallback(
    async (title: string) => {
      if (!user) return;
      const { data, error } = await supabase
        .from('recurring_tasks')
        .insert({
          user_id: user.id,
          title,
          order_index: Date.now(),
          created_at: Date.now(),
        })
        .select()
        .single();
        
      if (!error && data) {
        setRecurringTasks((prev) => [
          ...prev,
          {
            id: data.id,
            title: data.title,
            order: data.order_index,
            createdAt: Number(data.created_at),
          },
        ]);
      }
    },
    [user]
  );

  const deleteRecurringTask = useCallback(
    async (taskId: string) => {
      if (!user) return;
      const { error } = await supabase
        .from('recurring_tasks')
        .delete()
        .eq('id', taskId)
        .eq('user_id', user.id);

      if (!error) {
        setRecurringTasks((prev) => prev.filter((t) => t.id !== taskId));
      }
    },
    [user]
  );

  const seedDayWithRecurring = useCallback(
    async (dateStr: string) => {
      if (!user || recurringTasks.length === 0) return;

      const seedId = `${user.id}_${dateStr}`;
      
      // Check if already seeded
      const { data: seedData } = await supabase
        .from('seeded_days')
        .select('id')
        .eq('id', seedId)
        .single();

      if (seedData) return; // Already seeded

      // Mark as seeded first
      await supabase.from('seeded_days').insert({
        id: seedId,
        user_id: user.id,
        date_str: dateStr,
        seeded_at: Date.now(),
      });

      // Prepare tasks to insert
      const tasksToInsert = recurringTasks.map((rt) => ({
        user_id: user.id,
        date_str: dateStr,
        title: rt.title,
        completed: false,
        is_recurring: true,
        recurring_id: rt.id,
        order_index: rt.order,
        created_at: Date.now(),
      }));

      // Copy recurring tasks to the day
      await supabase.from('tasks').insert(tasksToInsert);
    },
    [user, recurringTasks]
  );

  return { recurringTasks, loading, addRecurringTask, deleteRecurringTask, seedDayWithRecurring };
};
