import React, { useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import 'jspdf-autotable';
import { useMonthSummary } from '../hooks/useMonthSummary';
import jsPDF from 'jspdf';

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

const getBarColor = (pct: number) => {
  if (pct === 100) return '#22c55e';
  if (pct >= 50) return '#f59e0b';
  return '#ef4444';
};

const MonthlySummary: React.FC = () => {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);

  const { days, totalTasks, completedTasks, completionPct, bestDay, worstDay, loading } =
    useMonthSummary(year, month);

  const chartData = days
    .filter((d) => d.total > 0)
    .map((d) => ({
      date: d.dateStr.slice(8), // day number
      pct: d.pct,
      label: `${d.completed}/${d.total}`,
    }));

  // ── CSV Export ──────────────────────────────────────────────
  const exportCSV = () => {
    const header = ['Date', 'Total Tasks', 'Completed', 'Completion %'];
    const rows = days
      .filter((d) => d.total > 0)
      .map((d) => [d.dateStr, d.total, d.completed, d.pct + '%']);

    const csvContent = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `todo-summary-${year}-${String(month).padStart(2, '0')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── PDF Export ──────────────────────────────────────────────
  const exportPDF = () => {
    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.setTextColor(99, 57, 230);
    doc.text('DailyDo — Monthly Summary', 20, 20);

    doc.setFontSize(12);
    doc.setTextColor(60, 60, 80);
    doc.text(`${MONTH_NAMES[month - 1]} ${year}`, 20, 30);

    doc.setFontSize(11);
    doc.setTextColor(80, 80, 100);
    doc.text(`Total Tasks: ${totalTasks}`, 20, 44);
    doc.text(`Completed: ${completedTasks}`, 20, 52);
    doc.text(`Completion Rate: ${completionPct}%`, 20, 60);
    if (bestDay) doc.text(`Best Day: ${bestDay.dateStr} (${bestDay.pct}%)`, 20, 68);
    if (worstDay && worstDay.dateStr !== bestDay?.dateStr)
      doc.text(`Worst Day: ${worstDay.dateStr} (${worstDay.pct}%)`, 20, 76);

    const tableData = days
      .filter((d) => d.total > 0)
      .map((d) => [d.dateStr, d.total, d.completed, `${d.pct}%`]);

    (doc as any).autoTable({
      head: [['Date', 'Total Tasks', 'Completed', 'Completion %']],
      body: tableData,
      startY: 88,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [99, 57, 230] },
    });

    doc.save(`todo-summary-${year}-${String(month).padStart(2, '0')}.pdf`);
  };

  const shiftMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setMonth(m);
    setYear(y);
  };

  const formatDayDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Monthly Summary</h1>
          <p className="page-subtitle">Your productivity overview</p>
        </div>

        <div className="month-selector">
          <button className="date-nav-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</button>
          <span style={{ fontWeight: 700, fontSize: '0.95rem', minWidth: '130px', textAlign: 'center' }}>
            {MONTH_NAMES[month - 1]} {year}
          </span>
          <button className="date-nav-btn" onClick={() => shiftMonth(1)} aria-label="Next month">›</button>
        </div>
      </div>

      {loading ? (
        <div className="empty-state"><div className="spinner" /></div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Tasks</div>
              <div className="stat-value">{totalTasks}</div>
              <div className="stat-sub">across the month</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Completed</div>
              <div className="stat-value">{completedTasks}</div>
              <div className="stat-sub">{totalTasks - completedTasks} remaining</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Completion Rate</div>
              <div className="stat-value">{completionPct}%</div>
              <div className="stat-sub">overall</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Active Days</div>
              <div className="stat-value">{days.filter((d) => d.total > 0).length}</div>
              <div className="stat-sub">days with tasks</div>
            </div>
          </div>

          {/* Best / Worst */}
          {(bestDay || worstDay) && (
            <div className="highlight-cards">
              {bestDay && (
                <div className="highlight-card">
                  <div className="highlight-icon green">🏆</div>
                  <div className="highlight-info">
                    <div className="highlight-label">Best Day</div>
                    <div className="highlight-date">{formatDayDate(bestDay.dateStr)}</div>
                    <div className="highlight-pct">{bestDay.completed}/{bestDay.total} — {bestDay.pct}%</div>
                  </div>
                </div>
              )}
              {worstDay && worstDay.dateStr !== bestDay?.dateStr && (
                <div className="highlight-card">
                  <div className="highlight-icon red">📉</div>
                  <div className="highlight-info">
                    <div className="highlight-label">Worst Day</div>
                    <div className="highlight-date">{formatDayDate(worstDay.dateStr)}</div>
                    <div className="highlight-pct">{worstDay.completed}/{worstDay.total} — {worstDay.pct}%</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Chart */}
          {chartData.length > 0 ? (
            <div className="chart-card">
              <div className="chart-title">Daily Completion Rate (%)</div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    axisLine={{ stroke: 'var(--border)' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: '10px',
                      fontSize: '0.82rem',
                      color: 'var(--text-primary)',
                    }}
                    cursor={{ fill: 'var(--bg-secondary)' }}
                    formatter={(value: any, _: any, props: any) => [
                      `${value}% (${props.payload.label})`, 'Completion'
                    ]}
                  />
                  <Bar dataKey="pct" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={index} fill={getBarColor(entry.pct)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📊</div>
              <div className="empty-text">No task data for this month yet.</div>
            </div>
          )}

          {/* Export */}
          <div className="export-actions">
            <button className="btn-export" onClick={exportCSV} id="export-csv-btn">
              📄 Export CSV
            </button>
            <button className="btn-export" onClick={exportPDF} id="export-pdf-btn">
              📑 Export PDF
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default MonthlySummary;
