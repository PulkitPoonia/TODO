import React, { useState, useRef, useEffect } from 'react';
import type { Task } from '../hooks/useTasks';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, title: string) => void;
}

const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onDelete, onUpdate }) => {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(task.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const commitEdit = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== task.title) {
      onUpdate(task.id, trimmed);
    } else {
      setEditValue(task.title);
    }
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') commitEdit();
    if (e.key === 'Escape') { setEditValue(task.title); setEditing(false); }
  };

  return (
    <div className={`task-item${task.completed ? ' completed' : ''}`} role="listitem">
      <button
        className={`task-checkbox${task.completed ? ' checked' : ''}`}
        onClick={() => onToggle(task.id, task.completed)}
        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
        aria-pressed={task.completed}
      >
        {task.completed && (
          <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
            <path d="M1 4L4 7L10 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </button>

      {editing ? (
        <input
          ref={inputRef}
          className="task-edit-input"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={commitEdit}
          onKeyDown={handleKeyDown}
          aria-label="Edit task title"
        />
      ) : (
        <span
          className={`task-title${task.completed ? ' strikethrough' : ''}`}
          onDoubleClick={() => setEditing(true)}
        >
          {task.title}
        </span>
      )}

      {task.isRecurring && (
        <span className="badge badge-recurring" title="Daily recurring task">🔁 Daily</span>
      )}

      <div className="task-actions" role="group" aria-label="Task actions">
        {!editing && (
          <button
            className="btn-icon"
            onClick={() => setEditing(true)}
            aria-label="Edit task"
            title="Edit"
          >
            ✏️
          </button>
        )}
        <button
          className="btn-icon danger"
          onClick={() => onDelete(task.id)}
          aria-label="Delete task"
          title="Delete"
        >
          🗑️
        </button>
      </div>
    </div>
  );
};

export default TaskItem;
