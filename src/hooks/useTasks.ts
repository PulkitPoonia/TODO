import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../contexts/AuthContext';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  isRecurring: boolean;
  recurringId?: string;
  order: number;
  createdAt: number;
}

export const useTasks = (dateStr: string) => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .eq('date_str', dateStr)
      .order('order_index', { ascending: true });

    if (!error && data) {
      setTasks(
        data.map((d: any) => ({
          id: d.id,
          title: d.title,
          completed: d.completed,
          isRecurring: d.is_recurring,
          recurringId: d.recurring_id,
          order: d.order_index,
          createdAt: Number(d.created_at),
        }))
      );
    }
    setLoading(false);
  }, [user, dateStr]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const addTask = useCallback(
    async (title: string, isRecurring = false, recurringId?: string) => {
      if (!user) return;
      const { data, error } = await supabase
        .from('tasks')
        .insert({
          user_id: user.id,
          date_str: dateStr,
          title,
          completed: false,
          is_recurring: isRecurring,
          recurring_id: recurringId || null,
          order_index: Date.now(),
          created_at: Date.now(),
        })
        .select()
        .single();
        
      if (!error && data) {
        setTasks((prev) => [
          ...prev,
          {
            id: data.id,
            title: data.title,
            completed: data.completed,
            isRecurring: data.is_recurring,
            recurringId: data.recurring_id,
            order: data.order_index,
            createdAt: Number(data.created_at),
          },
        ]);
      }
    },
    [user, dateStr]
  );

  const updateTask = useCallback(
    async (taskId: string, updates: Partial<Omit<Task, 'id'>>) => {
      if (!user) return;
      
      const updateData: any = {};
      if (updates.title !== undefined) updateData.title = updates.title;
      if (updates.completed !== undefined) updateData.completed = updates.completed;
      if (updates.order !== undefined) updateData.order_index = updates.order;
      
      const { error } = await supabase
        .from('tasks')
        .update(updateData)
        .eq('id', taskId)
        .eq('user_id', user.id);

      if (!error) {
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, ...updates } : t))
        );
      }
    },
    [user]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!user) return;
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)
        .eq('user_id', user.id);

      if (!error) {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
      }
    },
    [user]
  );

  const toggleComplete = useCallback(
    async (taskId: string, current: boolean) => {
      await updateTask(taskId, { completed: !current });
    },
    [updateTask]
  );

  return { tasks, loading, addTask, updateTask, deleteTask, toggleComplete };
};
