import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import TaskItem from '../components/TaskItem';
import AddTaskModal from '../components/AddTaskModal';
import { useTasks } from '../hooks/useTasks';
import { useRecurringTasks } from '../hooks/useRecurringTasks';

const pad = (n: number) => String(n).padStart(2, '0');
const toDateStr = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const formatDisplay = (dateStr: string) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const today = new Date();
  const todayStr = toDateStr(today);
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);

  const dayLabel =
    dateStr === todayStr ? 'Today' :
    dateStr === toDateStr(yesterday) ? 'Yesterday' :
    dateStr === toDateStr(tomorrow) ? 'Tomorrow' :
    date.toLocaleDateString('en-US', { weekday: 'long' });

  const dateLabel = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  return `${dayLabel} · ${dateLabel}`;
};

const DailyView: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialDate = searchParams.get('date') || toDateStr(new Date());
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [showModal, setShowModal] = useState(false);

  const { tasks, loading, addTask, updateTask, deleteTask, toggleComplete } = useTasks(selectedDate);
  const { seedDayWithRecurring } = useRecurringTasks();

  // Seed recurring tasks on first visit to a new day
  useEffect(() => {
    seedDayWithRecurring(selectedDate);
  }, [selectedDate, seedDayWithRecurring]);

  const shiftDay = (delta: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const next = new Date(y, m - 1, d + delta);
    setSelectedDate(toDateStr(next));
  };

  const handleAdd = async (title: string, isRecurring: boolean) => {
    await addTask(title, isRecurring);
  };

  const completedCount = tasks.filter((t) => t.completed).length;
  const totalCount = tasks.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const regularTasks = tasks.filter((t) => !t.isRecurring);
  const recurringTasks = tasks.filter((t) => t.isRecurring);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="date-nav">
            <button className="date-nav-btn" onClick={() => shiftDay(-1)} aria-label="Previous day">‹</button>
            <div className="date-display">{formatDisplay(selectedDate)}</div>
            <button className="date-nav-btn" onClick={() => shiftDay(1)} aria-label="Next day">›</button>
          </div>
        </div>
        <button
          className="add-btn"
          onClick={() => setShowModal(true)}
          id="add-task-btn"
          aria-label="Add new task"
        >
          + Add Task
        </button>
      </div>

      {totalCount > 0 && (
        <div className="daily-progress" aria-label={`${completedCount} of ${totalCount} tasks completed`}>
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {completedCount}/{totalCount}
          </span>
          <div className="progress-bar-wrap">
            <div className="progress-bar-fill" style={{ width: `${pct}%` }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} />
          </div>
          <span className="progress-text">{pct}%</span>
        </div>
      )}

      {loading ? (
        <div className="empty-state">
          <div className="spinner" />
        </div>
      ) : (
        <>
          {/* Recurring tasks */}
          {recurringTasks.length > 0 && (
            <>
              <div className="section-title">🔁 Daily Habits</div>
              <div className="task-list" role="list">
                {recurringTasks.map((t) => (
                  <TaskItem
                    key={t.id}
                    task={t}
                    onToggle={toggleComplete}
                    onDelete={deleteTask}
                    onUpdate={(id, title) => updateTask(id, { title })}
                  />
                ))}
              </div>
            </>
          )}

          {/* Regular tasks */}
          {regularTasks.length > 0 && (
            <>
              {recurringTasks.length > 0 && <div className="section-title">📋 Tasks</div>}
              <div className="task-list" role="list">
                {regularTasks.map((t) => (
                  <TaskItem
                    key={t.id}
                    task={t}
                    onToggle={toggleComplete}
                    onDelete={deleteTask}
                    onUpdate={(id, title) => updateTask(id, { title })}
                  />
                ))}
              </div>
            </>
          )}

          {totalCount === 0 && (
            <div className="empty-state">
              <div className="empty-icon">📝</div>
              <div className="empty-text">No tasks for this day. Add one to get started!</div>
            </div>
          )}
        </>
      )}

      {showModal && (
        <AddTaskModal
          onAdd={handleAdd}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
};

export default DailyView;
