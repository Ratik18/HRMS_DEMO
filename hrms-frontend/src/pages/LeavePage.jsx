import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { Alert, EmptyState, Loading } from '../components/Feedback';
import { LEAVE_STATUSES, leaveService, leaveTypeService } from '../services/leaveService';
import { getApiError } from '../services/api';
import { formatDate, formatDateTime, formatDays, inclusiveDays, labelize, toDateInput } from '../utils/format';

const num = (v) => Number(v) || 0;

export default function LeavePage() {
  const [types, setTypes] = useState([]);
  const [balances, setBalances] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [applyOpen, setApplyOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [t, b, l] = await Promise.allSettled([leaveTypeService.list(), leaveService.balance(), leaveService.my()]);
    setTypes(t.status === 'fulfilled' && Array.isArray(t.value.data) ? t.value.data : []);
    setBalances(b.status === 'fulfilled' && Array.isArray(b.value.data) ? b.value.data : []);
    setLeaves(l.status === 'fulfilled' && Array.isArray(l.value.data) ? l.value.data : []);
    const problems = [['Leave types', t], ['Balance', b], ['Requests', l]]
      .filter(([, r]) => r.status === 'rejected')
      .map(([label, r]) => ({ label, text: getApiError(r.reason) + (label === 'Leave types' && r.reason?.response?.status === 404 ? ' (the API gateway has no /api/leave-types route yet)' : '') }));
    const unique = [...new Set(problems.map((x) => x.text))];
    setError(unique.length === 1 ? unique[0] : problems.map((x) => `${x.label}: ${x.text}`).join('  |  '));
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const typeName = (id) => types.find((t) => t.id === id)?.name || `Leave type #${id}`;
  const cards = useMemo(() => balances.map((b) => {
    const total = num(b.balance); const used = num(b.consumed); const reserved = num(b.reserved);
    return { id: b.id, typeId: b.leaveType?.id, name: b.leaveType?.name || 'Leave', year: b.year, total, used, reserved, available: total - used - reserved };
  }), [balances]);
  const availableFor = (typeId) => cards.find((c) => c.typeId === typeId)?.available;

  const counts = useMemo(() => leaves.reduce((acc, l) => ({ ...acc, [l.status]: (acc[l.status] || 0) + 1 }), {}), [leaves]);
  const visible = leaves.filter((l) => filter === 'ALL' || l.status === filter);

  const cancel = async () => {
    setSaving(true); setError('');
    try { await leaveService.cancel(cancelTarget.id); setCancelTarget(null); setNotice('Leave request cancelled.'); await load(); }
    catch (err) { setError(getApiError(err)); setCancelTarget(null); } finally { setSaving(false); }
  };

  return <div className="stack-lg">
    <div className="toolbar-row"><div className="toolbar-copy"><div className="eyebrow">MY LEAVE</div><h2>Leave balance & requests</h2><p>Check what you have left and apply for time off.</p></div>
      <button className="button button-primary" onClick={() => { setNotice(''); setApplyOpen(true); }}><CalendarPlus size={17} /> Apply for leave</button></div>
    {notice && <Alert type="success">{notice}</Alert>}{error && <Alert>{error}</Alert>}

    {loading ? <section className="panel"><Loading label="Loading leave..." /></section> : <>
      {cards.length ? <div className="balance-grid">{cards.map((c, i) => {
        const pct = c.total > 0 ? Math.min(100, ((c.used + c.reserved) / c.total) * 100) : 0;
        return <article className="panel balance-card" key={c.id}>
          <div className="balance-top"><span className={`balance-dot balance-dot-${i % 4}`} /><strong>{c.name}</strong>{c.year && <small>{c.year}</small>}</div>
          <div className="balance-value">{formatDays(c.available)}<small> / {formatDays(c.total)} days left</small></div>
          <div className="bar-track"><div className={`bar-fill bar-fill-${i % 4}`} style={{ width: `${pct}%` }} /></div>
          <div className="balance-foot"><span>{formatDays(c.used)} used</span><span>{formatDays(c.reserved)} pending</span></div>
        </article>; })}</div>
        : <Alert type="info">No leave balance has been allocated to you for this year yet.</Alert>}

      <section className="panel tasks-panel">
        <div className="panel-heading"><h2>Leave history</h2>
          <div className="filter-tabs">{['ALL', ...LEAVE_STATUSES].map((s) => <button key={s} className={filter === s ? 'filter-tab-active' : ''} onClick={() => setFilter(s)}>{s === 'ALL' ? `All (${leaves.length})` : `${labelize(s)} (${counts[s] || 0})`}</button>)}</div></div>
        {visible.length ? <div className="table-scroll leave-table"><table className="data-table">
          <thead><tr><th>TYPE</th><th>FROM</th><th>TO</th><th>DAYS</th><th>REASON</th><th>STATUS</th><th>DECISION NOTE</th><th>APPLIED</th><th className="align-right">ACTION</th></tr></thead>
          <tbody>{visible.map((l) => <tr key={l.id}>
            <td className="salary-cell">{typeName(l.leaveTypeId)}</td><td>{formatDate(l.startDate)}</td><td>{formatDate(l.endDate)}</td><td>{formatDays(l.totalDays)}</td>
            <td className="remarks-cell" title={l.reason}>{l.reason}</td><td><StatusBadge value={l.status} /></td>
            <td className="remarks-cell" title={l.decisionComment || ''}>{l.decisionComment || '—'}</td><td>{formatDateTime(l.createdAt)}</td>
            <td className="align-right">{l.status === 'PENDING' && <button className="button button-quiet button-small" onClick={() => setCancelTarget(l)}>Cancel</button>}</td>
          </tr>)}</tbody></table></div>
          : <EmptyState title="No leave requests" description={filter === 'ALL' ? 'When you apply for leave it will show up here.' : 'No requests with this status.'} />}
      </section></>}

    {applyOpen && <ApplyModal types={types} availableFor={availableFor} onClose={() => setApplyOpen(false)} onSaved={async () => { setApplyOpen(false); setNotice('Leave request submitted for approval.'); await load(); }} />}
    {cancelTarget && <Modal title="Cancel leave request?" subtitle={`${typeName(cancelTarget.leaveTypeId)} · ${formatDate(cancelTarget.startDate)} – ${formatDate(cancelTarget.endDate)}`} onClose={() => setCancelTarget(null)}>
      <div className="confirm-actions"><button className="button button-quiet" onClick={() => setCancelTarget(null)}>Keep request</button><button className="button button-danger" disabled={saving} onClick={cancel}>{saving ? 'Cancelling...' : 'Cancel request'}</button></div></Modal>}
  </div>;
}

function ApplyModal({ types, availableFor, onClose, onSaved }) {
  const today = toDateInput();
  const [form, setForm] = useState({ leaveTypeId: '', startDate: today, endDate: today, reason: '' });
  const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  const days = inclusiveDays(form.startDate, form.endDate);
  const available = form.leaveTypeId ? availableFor(Number(form.leaveTypeId)) : undefined;
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (!form.leaveTypeId) return setError('Please choose a leave type.');
    if (form.startDate < today) return setError('Leave cannot start in the past.');
    if (!days) return setError('End date cannot be before start date.');
    if (!form.reason.trim()) return setError('Please give a reason for your leave.');
    setSaving(true);
    try { await leaveService.apply({ leaveTypeId: Number(form.leaveTypeId), startDate: form.startDate, endDate: form.endDate, reason: form.reason.trim() }); await onSaved(); }
    catch (err) { setError(getApiError(err)); setSaving(false); }
  };

  return <Modal title="Apply for leave" subtitle="Your request goes to HR for approval." onClose={onClose}>
    <form className="form-stack" onSubmit={submit}>
      <label className="form-field"><span>Leave type</span><select value={form.leaveTypeId} onChange={(e) => set({ leaveTypeId: e.target.value })}><option value="">Select leave type</option>{types.map((t) => <option key={t.id} value={t.id}>{t.name}{t.isPaid === false ? ' (unpaid)' : ''}</option>)}</select></label>
      {!types.length && <Alert type="info">No leave types could be loaded, so a request can’t be created yet.</Alert>}
      <div className="form-grid">
        <label className="form-field"><span>From</span><input type="date" min={today} value={form.startDate} onChange={(e) => set({ startDate: e.target.value, endDate: e.target.value > form.endDate ? e.target.value : form.endDate })} /></label>
        <label className="form-field"><span>To</span><input type="date" min={form.startDate} value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} /></label>
      </div>
      <div className="leave-days-chip"><strong>{days || 0}</strong> calendar {days === 1 ? 'day' : 'days'}{available !== undefined && <span className={days > available ? 'over' : ''}> · {formatDays(available)} available</span>}</div>
      {available !== undefined && days > available && <Alert type="info">This is more than your available balance for this leave type.</Alert>}
      <label className="form-field"><span>Reason <em className="hint-text">({form.reason.length}/500)</em></span><textarea rows="3" maxLength={500} placeholder="Briefly explain the reason for your leave..." value={form.reason} onChange={(e) => set({ reason: e.target.value })} /></label>
      {error && <Alert>{error}</Alert>}
      <div className="form-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={saving || !types.length}>{saving ? 'Submitting...' : 'Submit request'}</button></div>
    </form>
  </Modal>;
}
