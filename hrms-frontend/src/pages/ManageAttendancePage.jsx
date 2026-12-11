import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, ChevronLeft, ChevronRight, Edit3, Search } from 'lucide-react';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { Alert, EmptyState, Loading } from '../components/Feedback';
import { ATTENDANCE_STATUSES, attendanceService } from '../services/attendanceService';
import { getApiError } from '../services/api';
import { formatDate, formatDuration, formatTime, labelize, monthBounds, recordMinutes, toDateInput, toDateTimeInput, weekday } from '../utils/format';
import { useEmployeeDirectory } from '../utils/hooks';

const PAGE_SIZE = 12;

export default function ManageAttendancePage() {
  const today = new Date();
  const { nameOf, matches } = useEmployeeDirectory();
  const [range, setRange] = useState(() => ({ start: monthBounds(today.getFullYear(), today.getMonth()).start, end: toDateInput(today) }));
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState(null);
  const [summaryFor, setSummaryFor] = useState(null);

  const load = useCallback(async () => {
    if (!range.start || !range.end) return;
    if (range.start > range.end) { setError('Start date cannot be after end date.'); return; }
    setLoading(true); setError('');
    try {
      const response = await attendanceService.all(range.start, range.end);
      setRecords(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(getApiError(err)); setRecords([]);
    } finally { setLoading(false); }
  }, [range]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(0); }, [status, search, range]);

  const filtered = useMemo(() => records
    .filter((r) => status === 'ALL' || r.status === status)
    .filter((r) => matches(r.employeeId, search))
    .sort((a, b) => String(b.attendanceDate).localeCompare(String(a.attendanceDate)) || a.employeeId - b.employeeId), [records, status, search, nameOf]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const counts = useMemo(() => records.reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] || 0) + 1 }), {}), [records]);

  return <div className="stack-lg">
    <div className="toolbar-row"><div className="toolbar-copy"><div className="eyebrow">HR · ATTENDANCE ADMIN</div><h2>Attendance records <span className="count-chip">{records.length}</span></h2><p>Review everyone’s attendance, correct mistakes and pull summaries.</p></div>
      <div className="date-filter">
        <label className="form-field"><span>From</span><input type="date" value={range.start} max={range.end} onChange={(e) => setRange({ ...range, start: e.target.value })} /></label>
        <label className="form-field"><span>To</span><input type="date" value={range.end} min={range.start} onChange={(e) => setRange({ ...range, end: e.target.value })} /></label>
      </div></div>
    {notice && <Alert type="success">{notice}</Alert>}{error && <Alert>{error}</Alert>}
    <div className="stats-grid">
      {['PRESENT', 'HALF_DAY', 'ABSENT', 'ON_LEAVE'].map((key, i) => <div className="stat-card" key={key}><div className="stat-label">{labelize(key)}</div><div className={`stat-value`}>{counts[key] || 0}</div><div className="stat-foot">records in range</div></div>)}
    </div>
    <section className="panel table-panel">
      <div className="table-toolbar">
        <div className="search-field"><Search size={17} /><input placeholder="Search by name or employee ID..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select className="select-control filter-select" value={status} onChange={(e) => setStatus(e.target.value)}><option value="ALL">All statuses</option>{ATTENDANCE_STATUSES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}</select>
      </div>
      {loading ? <Loading label="Loading attendance..." /> : visible.length ? <>
        <div className="table-scroll"><table className="data-table">
          <thead><tr><th>EMPLOYEE</th><th>DATE</th><th>STATUS</th><th>CHECK IN</th><th>CHECK OUT</th><th>HOURS</th><th>REMARKS</th><th className="align-right">ACTIONS</th></tr></thead>
          <tbody>{visible.map((r) => <tr key={r.id}>
            <td><div className="employee-cell"><div><strong>{nameOf(r.employeeId)}</strong><small>ID {r.employeeId}</small></div></div></td>
            <td><div className="employee-cell"><div><strong>{formatDate(r.attendanceDate)}</strong><small>{weekday(r.attendanceDate)}</small></div></div></td>
            <td><StatusBadge value={r.status} /></td><td>{formatTime(r.checkIn)}</td><td>{formatTime(r.checkOut)}</td>
            <td>{formatDuration(recordMinutes(r))}</td><td className="remarks-cell" title={r.remarks || ''}>{r.remarks || '—'}</td>
            <td><div className="row-actions"><button className="icon-button" title="Employee summary" onClick={() => setSummaryFor(r.employeeId)}><BarChart3 size={16} /></button><button className="icon-button" title="Correct record" onClick={() => setEditing(r)}><Edit3 size={16} /></button></div></td>
          </tr>)}</tbody></table></div>
        <div className="table-footer"><span>Showing {page * PAGE_SIZE + 1}–{page * PAGE_SIZE + visible.length} of {filtered.length}</span>
          <div className="pagination"><button className="icon-button" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft size={16} /></button><span>Page {page + 1} of {pages}</span><button className="icon-button" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}><ChevronRight size={16} /></button></div></div>
      </> : <EmptyState title="No attendance records" description="Nothing matches the selected dates and filters." />}
    </section>
    {editing && <CorrectionModal record={editing} name={nameOf(editing.employeeId)} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); setNotice('Attendance record corrected.'); await load(); }} />}
    {summaryFor && <SummaryModal employeeId={summaryFor} name={nameOf(summaryFor)} range={range} onClose={() => setSummaryFor(null)} />}
  </div>;
}

function CorrectionModal({ record, name, onClose, onSaved }) {
  const [form, setForm] = useState({ checkIn: toDateTimeInput(record.checkIn), checkOut: toDateTimeInput(record.checkOut), status: record.status, remarks: record.remarks || '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const day = String(record.attendanceDate).slice(0, 10);
  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (form.checkIn && form.checkOut && form.checkOut < form.checkIn) { setError('Check-out cannot be earlier than check-in.'); return; }
    setSaving(true);
    try {
      await attendanceService.correct(record.id, {
        checkIn: form.checkIn ? `${form.checkIn}:00` : null,
        checkOut: form.checkOut ? `${form.checkOut}:00` : null,
        status: form.status,
        remarks: form.remarks.trim() || null,
      });
      await onSaved();
    } catch (err) { setError(getApiError(err)); setSaving(false); }
  };
  return <Modal title="Correct attendance" subtitle={`${name} · ${formatDate(day)}`} onClose={onClose}>
    <form className="form-stack" onSubmit={submit}>
      <div className="form-grid">
        <label className="form-field"><span>Check in</span><input type="datetime-local" min={`${day}T00:00`} max={`${day}T23:59`} value={form.checkIn} onChange={(e) => setForm({ ...form, checkIn: e.target.value })} /></label>
        <label className="form-field"><span>Check out</span><input type="datetime-local" min={`${day}T00:00`} max={`${day}T23:59`} value={form.checkOut} onChange={(e) => setForm({ ...form, checkOut: e.target.value })} /></label>
        <label className="form-field form-full"><span>Status</span><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{ATTENDANCE_STATUSES.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}</select></label>
        <label className="form-field form-full"><span>Remarks</span><textarea rows="3" maxLength={255} placeholder="Reason for the correction..." value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></label>
      </div>
      <p className="hint-text">Times must fall on the attendance date. Leaving a time blank clears it.</p>
      {error && <Alert>{error}</Alert>}
      <div className="form-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : 'Save correction'}</button></div>
    </form>
  </Modal>;
}

function SummaryModal({ employeeId, name, range, onClose }) {
  const [data, setData] = useState(null); const [error, setError] = useState('');
  useEffect(() => {
    attendanceService.summary(employeeId, range.start, range.end).then((r) => setData(r.data)).catch((e) => setError(getApiError(e)));
  }, [employeeId, range]);
  const items = data ? [['Present', data.totalPresent], ['Absent', data.totalAbsent], ['Half day', data.totalHalfDay], ['On leave', data.totalLeave], ['Holidays', data.totalHolidays], ['Week off', data.totalWeekOff]] : [];
  return <Modal title="Attendance summary" subtitle={`${name} · ${formatDate(range.start)} – ${formatDate(range.end)}`} onClose={onClose}>
    {error && <Alert>{error}</Alert>}{!data && !error && <Loading label="Loading summary..." />}
    {data && <div className="summary-grid">{items.map(([label, value]) => <div className="stat-card" key={label}><div className="stat-label">{label}</div><div className="stat-value">{value}</div></div>)}
      <div className="stat-card summary-wide"><div className="stat-label">Working time</div><div className="stat-value stat-value-sm">{formatDuration(data.totalWorkingMinutes || 0)}</div><div className="stat-foot">{data.totalWorkingHours ?? 0} hours in this period</div></div></div>}
  </Modal>;
}
