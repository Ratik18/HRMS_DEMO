import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import Modal from '../components/Modal';
import { Alert, EmptyState, Loading } from '../components/Feedback';
import { leaveTypeService } from '../services/leaveService';
import { getApiError } from '../services/api';
import { formatDays } from '../utils/format';

const blank = { code: '', name: '', accrualRatePerMonth: '1', maxCarryForward: '0', isPaid: 'true' };

// The leave service lets ADMIN/HR list and create leave types (there is no edit/delete API).
export default function LeaveTypesPage() {
  const [items, setItems] = useState([]); const [loading, setLoading] = useState(true);
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(false); const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false); const [formError, setFormError] = useState('');

  const load = async () => {
    setLoading(true);
    try { const r = await leaveTypeService.list(); setItems(Array.isArray(r.data) ? r.data : []); setError(''); }
    catch (err) { setError(getApiError(err)); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(blank); setFormError(''); setModal(true); };
  const save = async (event) => {
    event.preventDefault(); setSaving(true); setFormError('');
    try {
      await leaveTypeService.create({
        code: form.code.trim().toUpperCase(), name: form.name.trim(),
        accrualRatePerMonth: Number(form.accrualRatePerMonth),
        maxCarryForward: form.maxCarryForward === '' ? null : Number(form.maxCarryForward),
        isPaid: form.isPaid === 'true',
      });
      setModal(false); setNotice('Leave type created.'); await load();
    } catch (err) { setFormError(getApiError(err)); } finally { setSaving(false); }
  };

  return <div className="stack-lg">
    <div className="toolbar-row"><div className="toolbar-copy"><div className="eyebrow">HR · LEAVE POLICY</div><h2>Leave types <span className="count-chip">{items.length}</span></h2><p>The kinds of leave employees can take and how they accrue.</p></div>
      <button className="button button-primary" onClick={openCreate}><Plus size={17} /> Add leave type</button></div>
    {notice && <Alert type="success">{notice}</Alert>}{error && <Alert>{error}</Alert>}
    <section className="panel table-panel">
      {loading ? <Loading label="Loading leave types..." /> : items.length ? <div className="table-scroll"><table className="data-table">
        <thead><tr><th>CODE</th><th>NAME</th><th>ACCRUAL / MONTH</th><th>MAX CARRY FORWARD</th><th>PAY</th></tr></thead>
        <tbody>{items.map((t) => <tr key={t.id}><td className="salary-cell">{t.code}</td><td>{t.name}</td><td>{formatDays(t.accrualRatePerMonth)} days</td><td>{t.maxCarryForward ?? '—'}</td>
          <td><span className={`status-badge ${t.isPaid ? 'status-active' : 'status-inactive'}`}>{t.isPaid ? 'Paid' : 'Unpaid'}</span></td></tr>)}</tbody></table></div>
        : <EmptyState title="No leave types yet" description="Create types like Casual, Sick or Earned leave." action={<button className="button button-primary" onClick={openCreate}><Plus size={16} /> Add leave type</button>} />}
    </section>
    {modal && <Modal title="Add leave type" subtitle="Set the code, accrual rate and carry-forward limit." onClose={() => setModal(false)}>
      <form className="form-stack" onSubmit={save}><div className="form-grid">
        <label className="form-field"><span>Code</span><input required maxLength={50} placeholder="e.g. CL" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></label>
        <label className="form-field"><span>Name</span><input required maxLength={100} placeholder="e.g. Casual Leave" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="form-field"><span>Accrual per month (days)</span><input required type="number" min="0" step="0.25" value={form.accrualRatePerMonth} onChange={(e) => setForm({ ...form, accrualRatePerMonth: e.target.value })} /></label>
        <label className="form-field"><span>Max carry forward (days)</span><input type="number" min="0" step="1" value={form.maxCarryForward} onChange={(e) => setForm({ ...form, maxCarryForward: e.target.value })} /></label>
        <label className="form-field form-full"><span>Pay</span><select value={form.isPaid} onChange={(e) => setForm({ ...form, isPaid: e.target.value })}><option value="true">Paid leave</option><option value="false">Unpaid leave</option></select></label></div>
        {formError && <Alert>{formError}</Alert>}
        <div className="form-actions"><button type="button" className="button button-quiet" onClick={() => setModal(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : 'Create leave type'}</button></div></form></Modal>}
  </div>;
}
