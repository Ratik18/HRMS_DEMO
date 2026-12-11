import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { Alert, EmptyState, Loading } from '../components/Feedback';
import { LEAVE_STATUSES, leaveService, leaveTypeService } from '../services/leaveService';
import { getApiError } from '../services/api';
import { formatDate, formatDateTime, formatDays, labelize } from '../utils/format';
import { useEmployeeDirectory } from '../utils/hooks';

export default function LeaveApprovalsPage() {
  const [status, setStatus] = useState('PENDING');
  const { nameOf, matches } = useEmployeeDirectory();
  const [items, setItems] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [decision, setDecision] = useState(null); // { leave, action }

  useEffect(() => { leaveTypeService.list().then((r) => setTypes(Array.isArray(r.data) ? r.data : [])).catch(() => {}); }, []);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const r = await leaveService.byStatus(status); setItems(Array.isArray(r.data) ? r.data : []); }
    catch (err) { setError(getApiError(err)); setItems([]); } finally { setLoading(false); }
  }, [status]);
  useEffect(() => { load(); }, [load]);

  const typeName = (id) => types.find((t) => t.id === id)?.name || `Type #${id}`;
  const visible = useMemo(() => items.filter((l) => matches(l.employeeId, search)), [items, search, nameOf]);

  return <div className="stack-lg">
    <div className="toolbar-row"><div className="toolbar-copy"><div className="eyebrow">HR · LEAVE APPROVALS</div><h2>Leave requests <span className="count-chip">{items.length}</span></h2><p>Review and decide on employee leave requests.</p></div></div>
    {notice && <Alert type="success">{notice}</Alert>}{error && <Alert>{error}</Alert>}
    <section className="panel table-panel">
      <div className="table-toolbar">
        <div className="filter-tabs">{LEAVE_STATUSES.map((s) => <button key={s} className={status === s ? 'filter-tab-active' : ''} onClick={() => setStatus(s)}>{labelize(s)}</button>)}</div>
        <div className="search-field"><Search size={17} /><input placeholder="Search by name or employee ID..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      </div>
      {loading ? <Loading label="Loading requests..." /> : visible.length ? <div className="table-scroll"><table className="data-table">
        <thead><tr><th>EMPLOYEE</th><th>TYPE</th><th>FROM</th><th>TO</th><th>DAYS</th><th>REASON</th><th>APPLIED</th><th>STATUS</th><th className="align-right">{status === 'PENDING' ? 'DECISION' : 'NOTE'}</th></tr></thead>
        <tbody>{visible.map((l) => <tr key={l.id}>
          <td><div className="employee-cell"><div><strong>{nameOf(l.employeeId)}</strong><small>ID {l.employeeId}</small></div></div></td><td>{typeName(l.leaveTypeId)}</td><td>{formatDate(l.startDate)}</td><td>{formatDate(l.endDate)}</td><td>{formatDays(l.totalDays)}</td>
          <td className="remarks-cell" title={l.reason}>{l.reason}</td><td>{formatDateTime(l.createdAt)}</td><td><StatusBadge value={l.status} /></td>
          <td className="align-right">{l.status === 'PENDING'
            ? <div className="row-actions"><button className="button button-success button-small" onClick={() => setDecision({ leave: l, action: 'approve' })}><Check size={14} /> Approve</button><button className="button button-quiet button-small" onClick={() => setDecision({ leave: l, action: 'reject' })}><X size={14} /> Reject</button></div>
            : <span className="remarks-cell" title={l.decisionComment || ''}>{l.decisionComment || '—'}</span>}</td>
        </tr>)}</tbody></table></div>
        : <EmptyState title={`No ${labelize(status)} requests`} description={status === 'PENDING' ? 'You’re all caught up — nothing is waiting for approval.' : 'Nothing to show here.'} />}
    </section>
    {decision && <DecisionModal {...decision} typeName={typeName(decision.leave.leaveTypeId)} employeeLabel={nameOf(decision.leave.employeeId)} onClose={() => setDecision(null)}
      onDone={async (msg) => { setDecision(null); setNotice(msg); await load(); }} />}
  </div>;
}

function DecisionModal({ leave, action, typeName, employeeLabel, onClose, onDone }) {
  const approving = action === 'approve';
  const [comment, setComment] = useState(''); const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    if (!comment.trim()) return setError('A comment is required.');
    setSaving(true); setError('');
    try { await (approving ? leaveService.approve : leaveService.reject)(leave.id, comment.trim()); await onDone(`Leave request ${approving ? 'approved' : 'rejected'}.`); }
    catch (err) { setError(getApiError(err)); setSaving(false); }
  };
  return <Modal title={approving ? 'Approve leave' : 'Reject leave'} subtitle={`${employeeLabel} · ${typeName} · ${formatDate(leave.startDate)} – ${formatDate(leave.endDate)} (${formatDays(leave.totalDays)} days)`} onClose={onClose}>
    <form className="form-stack" onSubmit={submit}>
      <div className="leave-reason"><span className="eyebrow">REASON GIVEN</span><p>{leave.reason}</p></div>
      <label className="form-field"><span>Comment <em className="hint-text">({comment.length}/500)</em></span><textarea autoFocus rows="3" maxLength={500} placeholder={approving ? 'e.g. Approved. Enjoy your time off.' : 'Tell the employee why this was rejected...'} value={comment} onChange={(e) => setComment(e.target.value)} /></label>
      {error && <Alert>{error}</Alert>}
      <div className="form-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className={`button ${approving ? 'button-primary' : 'button-danger'}`} disabled={saving}>{saving ? 'Saving...' : approving ? 'Approve request' : 'Reject request'}</button></div>
    </form>
  </Modal>;
}
