import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CalendarOff, ChevronLeft, ChevronRight, Clock, LogIn, LogOut, Timer, UserX } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { Alert, EmptyState, Loading } from '../components/Feedback';
import { attendanceService } from '../services/attendanceService';
import { getApiError } from '../services/api';
import { useNow } from '../utils/hooks';
import {
  formatDate, formatDuration, formatTime, monthBounds, recordMinutes, toDateInput, toLocalDateTime, weekday, workedMinutes,
} from '../utils/format';

const NON_WORKING = ['HOLIDAY', 'WEEK_OFF', 'ON_LEAVE', 'ABSENT'];

export default function AttendancePage() {
  const now = useNow();
  const todayStr = toDateInput(now);
  const [cursor, setCursor] = useState(() => ({ year: new Date().getFullYear(), month: new Date().getMonth() }));
  const [records, setRecords] = useState([]);
  const [apiSummary, setApiSummary] = useState(null);
  const [todayRecord, setTodayRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const { start, end } = useMemo(() => monthBounds(cursor.year, cursor.month), [cursor]);

  const loadToday = useCallback(async () => {
    try {
      const response = await attendanceService.my(todayStr, todayStr);
      setTodayRecord(Array.isArray(response.data) ? response.data[0] || null : null);
    } catch (err) {
      setError(getApiError(err));
    }
  }, [todayStr]);

  const loadMonth = useCallback(async () => {
    setLoading(true);
    try {
      // The list and the server-side summary (counts + working hours) for the same month
      const [list, summary] = await Promise.allSettled([attendanceService.my(start, end), attendanceService.mySummary(start, end)]);
      if (list.status === 'rejected') throw list.reason;
      setRecords(Array.isArray(list.value.data) ? list.value.data : []);
      setApiSummary(summary.status === 'fulfilled' ? summary.value.data : null);
    } catch (err) {
      setError(getApiError(err));
      setRecords([]);
      setApiSummary(null);
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => { loadToday(); }, [loadToday]);
  useEffect(() => { loadMonth(); }, [loadMonth]);

  const punch = async (type) => {
    setBusy(true); setError(''); setNotice('');
    try {
      if (type === 'in') await attendanceService.checkIn(toLocalDateTime());
      else await attendanceService.checkOut(toLocalDateTime());
      setNotice(type === 'in' ? 'You are checked in. Have a productive day!' : 'You are checked out. See you tomorrow!');
      await Promise.all([loadToday(), loadMonth()]);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const sorted = useMemo(() => [...records].sort((a, b) => String(b.attendanceDate).localeCompare(String(a.attendanceDate))), [records]);
  const totals = useMemo(() => {
    const counts = { PRESENT: 0, HALF_DAY: 0, ABSENT: 0, ON_LEAVE: 0, HOLIDAY: 0, WEEK_OFF: 0 };
    let minutes = 0; let workedDays = 0;
    records.forEach((record) => {
      if (counts[record.status] !== undefined) counts[record.status] += 1;
      const worked = recordMinutes(record);
      if (worked) { minutes += worked; workedDays += 1; }
    });
    // Prefer the numbers calculated by the attendance-service when available
    if (apiSummary) {
      counts.PRESENT = apiSummary.totalPresent ?? counts.PRESENT;
      counts.HALF_DAY = apiSummary.totalHalfDay ?? counts.HALF_DAY;
      counts.ABSENT = apiSummary.totalAbsent ?? counts.ABSENT;
      counts.ON_LEAVE = apiSummary.totalLeave ?? counts.ON_LEAVE;
      counts.HOLIDAY = apiSummary.totalHolidays ?? counts.HOLIDAY;
      counts.WEEK_OFF = apiSummary.totalWeekOff ?? counts.WEEK_OFF;
      minutes = apiSummary.totalWorkingMinutes ?? minutes;
    }
    return { counts, minutes, average: workedDays ? Math.round(minutes / workedDays) : 0 };
  }, [records, apiSummary]);

  const isCurrentMonth = cursor.year === now.getFullYear() && cursor.month === now.getMonth();
  const shiftMonth = (delta) => setCursor(({ year, month }) => {
    const next = new Date(year, month + delta, 1);
    return { year: next.getFullYear(), month: next.getMonth() };
  });
  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const working = todayRecord?.checkIn && !todayRecord?.checkOut;
  const elapsed = working ? workedMinutes(todayRecord.checkIn, toLocalDateTime(now)) : 0;
  const finished = todayRecord?.checkIn && todayRecord?.checkOut;
  const markedOff = todayRecord && !todayRecord.checkIn && NON_WORKING.includes(todayRecord.status);

  return <div className="stack-lg">
    <section className="panel punch-card">
      <div className="punch-clock">
        <span className="eyebrow">{now.toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase()}</span>
        <div className="punch-time">{now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</div>
      </div>
      <div className="punch-state">
        {!todayRecord && <><strong>You haven’t checked in today</strong><span>Tap check in when you start your day.</span></>}
        {working && <><strong>Checked in at {formatTime(todayRecord.checkIn)}</strong><span>Working for {elapsed ? formatDuration(elapsed) : 'less than a minute'}</span></>}
        {finished && <><strong>Day complete · {formatDuration(workedMinutes(todayRecord.checkIn, todayRecord.checkOut))}</strong><span>{formatTime(todayRecord.checkIn)} → {formatTime(todayRecord.checkOut)}</span></>}
        {markedOff && <><strong>Today is marked as <StatusBadge value={todayRecord.status} /></strong><span>{todayRecord.remarks || 'No check-in is needed for this day.'}</span></>}
      </div>
      <div className="punch-actions">
        {!todayRecord && <button className="button button-primary punch-button" disabled={busy} onClick={() => punch('in')}><LogIn size={17} /> {busy ? 'Checking in...' : 'Check in'}</button>}
        {working && <button className="button button-danger punch-button" disabled={busy} onClick={() => punch('out')}><LogOut size={17} /> {busy ? 'Checking out...' : 'Check out'}</button>}
        {(finished || markedOff) && <span className="punch-done"><CalendarCheck size={16} /> Nothing more to do today</span>}
      </div>
    </section>

    {notice && <Alert type="success">{notice}</Alert>}
    {error && <Alert>{error}</Alert>}

    <div className="toolbar-row">
      <div className="toolbar-copy"><div className="eyebrow">MY ATTENDANCE</div><h2>{monthLabel} <span className="count-chip">{records.length}</span></h2><p>Your daily check-ins and working hours for the month.</p></div>
      <div className="month-nav">
        <button className="icon-button" aria-label="Previous month" onClick={() => shiftMonth(-1)}><ChevronLeft size={18} /></button>
        <button className="button button-quiet" onClick={() => setCursor({ year: new Date().getFullYear(), month: new Date().getMonth() })} disabled={isCurrentMonth}>This month</button>
        <button className="icon-button" aria-label="Next month" onClick={() => shiftMonth(1)} disabled={isCurrentMonth}><ChevronRight size={18} /></button>
      </div>
    </div>

    <div className="stats-grid">
      <div className="stat-card"><div className="stat-icon stat-mint"><CalendarCheck size={17} /></div><div className="stat-label">Days present</div><div className="stat-value">{totals.counts.PRESENT}</div><div className="stat-foot">{totals.counts.HALF_DAY} half {totals.counts.HALF_DAY === 1 ? 'day' : 'days'}</div></div>
      <div className="stat-card"><div className="stat-icon stat-peach"><UserX size={17} /></div><div className="stat-label">Days absent</div><div className="stat-value">{totals.counts.ABSENT}</div><div className="stat-foot">This month</div></div>
      <div className="stat-card"><div className="stat-icon stat-blue"><CalendarOff size={17} /></div><div className="stat-label">On leave</div><div className="stat-value">{totals.counts.ON_LEAVE}</div><div className="stat-foot">{totals.counts.HOLIDAY} holidays · {totals.counts.WEEK_OFF} week-offs</div></div>
      <div className="stat-card"><div className="stat-icon stat-violet"><Timer size={17} /></div><div className="stat-label">Hours logged</div><div className="stat-value stat-value-sm">{formatDuration(totals.minutes)}</div><div className="stat-foot">{totals.average ? `Avg ${formatDuration(totals.average)} per day` : 'No completed days yet'}</div></div>
    </div>

    <section className="panel table-panel">
      {loading ? <Loading label="Loading attendance..." /> : sorted.length ? <div className="table-scroll"><table className="data-table">
        <thead><tr><th>DATE</th><th>STATUS</th><th>CHECK IN</th><th>CHECK OUT</th><th>HOURS</th><th>REMARKS</th></tr></thead>
        <tbody>{sorted.map((record) => <tr key={record.id}>
          <td><div className="employee-cell"><div><strong>{formatDate(record.attendanceDate)}</strong><small>{weekday(record.attendanceDate)}</small></div></div></td>
          <td><StatusBadge value={record.status} /></td>
          <td>{formatTime(record.checkIn)}</td><td>{formatTime(record.checkOut)}</td>
          <td className="salary-cell">{formatDuration(recordMinutes(record))}</td>
          <td className="remarks-cell" title={record.remarks || ''}>{record.remarks || '—'}</td>
        </tr>)}</tbody></table></div>
        : <EmptyState title="No attendance for this month" description="Your check-ins will appear here once you start recording attendance." action={isCurrentMonth && !todayRecord && <button className="button button-primary" disabled={busy} onClick={() => punch('in')}><Clock size={16} /> Check in now</button>} />}
    </section>
  </div>;
}
