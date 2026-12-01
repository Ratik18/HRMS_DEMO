import { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import Modal from '../components/Modal';
import { Alert, EmptyState, Loading } from '../components/Feedback';
import { leaveTypeService } from '../services/leaveService';
import { getApiError } from '../services/api';
import { formatDays } from '../utils/format';

const blank = { code: '', name: '', accrualRatePerMonth: '1', maxCarryForward: '0', isPaid: 'true' };

export default function LeaveTypesPage() {
  const [items, setItems] = useState([]); const [loading, setLoading] = useState(true);
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(false); const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank); const [saving, setSaving] = useState(false); const [target, setTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try { const r = await leaveTypeService.list(); setItems(Array.isArray(r.data) ? r.data : []); setError(''); }
    catch (err) { setError(getApiError(err)); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(blank); setError(''); setModal(true); };
  const openEdit = (t) => { setEditing(t); setForm({ code: t.code || '', name: t.name || '', accrualRatePerMonth: String(t.accrualRatePerMonth ?? ''), maxCarryForward: String(t.maxCarryForward ?? ''), isPaid: String(t.isPaid !== false) }); setError(''); setModal(true); };

  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError('');
    const payload = {
      code: form.code.trim().toUpperCase(), name: form.name.trim(),
      accrualRatePerMonth: Number(form.accrualRatePerMonth),
      maxCarryForward: form.maxCarryForward === '' ? null : Number(form.maxCarryForward),
      isPaid: form.isPaid === 'true',
    };
    try {
      if (editing) await leaveTypeService.update(editing.id, payload); else await leaveTypeService.create(payload);
      setModal(false); setNotice(`Leave type ${editing ? 'updated' : 'created'}.`); await load();
    } catch (err) { setError(getApiError(err)); } finally { setSaving(false); }
  };
  const remove = async () => {
    setSaving(true);
    try { await leaveTypeService.remove(target.id); setTarget(null); setNotice('Leave type deleted.'); await load(); }
    catch (err) { setError(getApiError(err)); setTarget(null); } finally { setSaving(false); }
  };

  return <div className="stack-lg">
    <div className="toolbar-row"><div className="toolbar-copy"><div className="eyebrow">HR · LEAVE POLICY</div><h2>Leave types <span className="count-chip">{items.length}</span></h2><p>Define the kinds of leave employees can take and how they accrue.</p></div>
      <button className="button button-primary" onClick={openCreate}><Plus size={17} /> Add leave type</button></div>
    {notice && <Alert type="success">{notice}</Alert>}{error && !modal && <Alert>{error}</Alert>}
    <section className="panel table-panel">
      {loading ? <Loading label="Loading leave types..." /> : items.length ? <div className="table-scroll"><table className="data-table">
        <thead><tr><th>CODE</th><th>NAME</th><th>ACCRUAL / MONTH</th><th>MAX CARRY FORWARD</th><th>PAID</th><th className="align-right">ACTIONS</th></tr></thead>
        <tbody>{items.map((t) => <tr key={t.id}><td className="salary-cell">{t.code}</td><td>{t.name}</td><td>{formatDays(t.accrualRatePerMonth)} days</td><td>{t.maxCarryForward ?? '—'}</td>
          <td><span className={`status-badge ${t.isPaid ? 'status-active' : 'status-inactive'}`}>{t.isPaid ? 'Paid' : 'Unpaid'}</span></td>
          <td><div className="row-actions"><button className="icon-button" title="Edit" onClick={() => openEdit(t)}><Edit3 size={16} /></button><button className="icon-button danger-icon" title="Delete" onClick={() => setTarget(t)}><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div>
        : <EmptyState title="No leave types yet" description="Create types like Casual, Sick or Earned leave." action={<button className="button button-primary" onClick={openCreate}><Plus size={16} /> Add leave type</button>} />}
    </section>
    {modal && <Modal title={`${editing ? 'Edit' : 'Add'} leave type`} subtitle="Set the code, accrual rate and carry-forward limit." onClose={() => setModal(false)}>
      <form className="form-stack" onSubmit={save}><div className="form-grid">
        <label className="form-field"><span>Code</span><input required maxLength={20} placeholder="e.g. CL" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></label>
        <label className="form-field"><span>Name</span><input required maxLength={100} placeholder="e.g. Casual Leave" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="form-field"><span>Accrual per month (days)</span><input required type="number" min="0" step="0.25" value={form.accrualRatePerMonth} onChange={(e) => setForm({ ...form, accrualRatePerMonth: e.target.value })} /></label>
        <label className="form-field"><span>Max carry forward (days)</span><input type="number" min="0" step="1" value={form.maxCarryForward} onChange={(e) => setForm({ ...form, maxCarryForward: e.target.value })} /></label>
        <label className="form-field form-full"><span>Pay</span><select value={form.isPaid} onChange={(e) => setForm({ ...form, isPaid: e.target.value })}><option value="true">Paid leave</option><option value="false">Unpaid leave</option></select></label></div>
        {error && <Alert>{error}</Alert>}
        <div className="form-actions"><button type="button" className="button button-quiet" onClick={() => setModal(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Create leave type'}</button></div></form></Modal>}
    {target && <Modal title="Delete leave type?" subtitle={`“${target.name}” will be removed. Types already used by balances or requests may not be deletable.`} onClose={() => setTarget(null)}>
      <div className="confirm-actions"><button className="button button-quiet" onClick={() => setTarget(null)}>Cancel</button><button className="button button-danger" disabled={saving} onClick={remove}>{saving ? 'Deleting...' : 'Delete'}</button></div></Modal>}
  </div>;
}
