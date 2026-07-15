import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMonthSummary } from '../hooks/useMonthSummary';
import type { DayStat } from '../hooks/useMonthSummary';

const pad = (n: number) => String(n).padStart(2, '0');
const toDateStr = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

const getDayClass = (stat: DayStat | undefined): string => {
  if (!stat || stat.total === 0) return 'cal-none';
  if (stat.pct === 100) return 'cal-green';
  if (stat.pct === 0) return 'cal-red';
  return 'cal-yellow';
};

const CalendarView: React.FC = () => {
  const navigate = useNavigate();
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1); // 1-indexed
  const [selectedDate, setSelectedDate] = useState(toDateStr(today));

  const { days, loading } = useMonthSummary(year, month);

  const statsMap = new Map<string, DayStat>();
  days.forEach((d) => statsMap.set(d.dateStr, d));

  // Build calendar grid
  const firstDay = new Date(year, month - 1, 1);
  const startDow = firstDay.getDay(); // 0=Sun
  const daysInMonth = new Date(year, month, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(startDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  // Pad to multiple of 7
  while (cells.length % 7 !== 0) cells.push(null);

  const shiftMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setMonth(m);
    setYear(y);
  };

  const todayStr = toDateStr(today);

  const handleDayClick = (day: number) => {
    const dateStr = `${year}-${pad(month)}-${pad(day)}`;
    setSelectedDate(dateStr);
    navigate(`/daily?date=${dateStr}`);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Calendar</h1>
          <p className="page-subtitle">Click any date to view its tasks</p>
        </div>
      </div>

      <div className="calendar-wrap">
        {/* Header */}
        <div className="calendar-header">
          <h2 className="calendar-month-label">{MONTH_NAMES[month - 1]} {year}</h2>
          <div className="calendar-nav">
            <button className="calendar-nav-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</button>
            <button
              className="calendar-nav-btn"
              onClick={() => { setYear(today.getFullYear()); setMonth(today.getMonth() + 1); }}
              aria-label="Go to today"
              style={{ fontSize: '0.75rem', fontWeight: 700, width: 'auto', padding: '0 10px' }}
            >
              Today
            </button>
            <button className="calendar-nav-btn" onClick={() => shiftMonth(1)} aria-label="Next month">›</button>
          </div>
        </div>

        {/* Weekday labels */}
        <div className="calendar-weekdays" aria-hidden="true">
          {WEEKDAYS.map((w) => (
            <div key={w} className="calendar-weekday">{w}</div>
          ))}
        </div>

        {/* Day grid */}
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center' }}>
            <div className="spinner" />
          </div>
        ) : (
          <div className="calendar-grid" role="grid" aria-label={`${MONTH_NAMES[month - 1]} ${year} calendar`}>
            {cells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="calendar-day empty" aria-hidden="true" />;
              }
              const dateStr = `${year}-${pad(month)}-${pad(day)}`;
              const stat = statsMap.get(dateStr);
              const dayClass = getDayClass(stat);
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;

              return (
                <button
                  key={dateStr}
                  className={`calendar-day ${dayClass}${isToday ? ' today' : ''}${isSelected ? ' selected' : ''}`}
                  onClick={() => handleDayClick(day)}
                  aria-label={`${MONTH_NAMES[month - 1]} ${day}: ${
                    stat && stat.total > 0
                      ? `${stat.completed}/${stat.total} tasks (${stat.pct}%)`
                      : 'No tasks'
                  }`}
                  role="gridcell"
                >
                  <span className="calendar-day-num">{day}</span>
                  {stat && stat.total > 0 && <span className="calendar-day-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}

        {/* Legend */}
        <div className="calendar-legend" aria-label="Color legend">
          <div className="legend-item"><span className="legend-dot" style={{ background: 'var(--green)' }} />All done</div>
          <div className="legend-item"><span className="legend-dot" style={{ background: 'var(--yellow)' }} />Partial</div>
          <div className="legend-item"><span className="legend-dot" style={{ background: 'var(--red)' }} />None done</div>
          <div className="legend-item"><span className="legend-dot" style={{ background: 'var(--gray)' }} />No tasks</div>
        </div>
      </div>
    </div>
  );
};

export default CalendarView;
