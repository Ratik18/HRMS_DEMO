import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { Alert } from '../components/Feedback';
import { leaveService, leaveTypeService } from '../services/leaveService';
import { getApiError } from '../services/api';
import { employeeName, formatDays } from '../utils/format';
import { SHOW_EMPLOYEE_NAMES, useEmployeeDirectory } from '../utils/hooks';

// HR/Admin set (create or update) the leave balance of an employee for a leave type and year.
export default function LeaveBalancesPage() {
  const { people } = useEmployeeDirectory();
  const [types, setTypes] = useState([]);
  const [form, setForm] = useState({ employeeId: '', leaveTypeId: '', year: String(new Date().getFullYear()), balance: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [updates, setUpdates] = useState([]);

  useEffect(() => {
    leaveTypeService.list().then((r) => setTypes(Array.isArray(r.data) ? r.data : [])).catch((err) => setError(getApiError(err)));
  }, []);

  const submit = async (event) => {
    event.preventDefault(); setError('');
    const balance = Number(form.balance);
    if (!form.employeeId || !form.leaveTypeId) return setError('Enter the employee ID and choose a leave type.');
    if (Number.isNaN(balance) || balance < 0 || balance > 999.99) return setError('Balance must be between 0 and 999.99 days.');
    setSaving(true);
    try {
      await leaveService.setBalance({ employeeId: Number(form.employeeId), leaveTypeId: Number(form.leaveTypeId), year: Number(form.year), balance });
      const person = people.find((p) => String(p.id) === form.employeeId);
      const type = types.find((t) => String(t.id) === form.leaveTypeId);
      setUpdates((list) => [{ key: Date.now(), who: person ? employeeName(person) : `Employee #${form.employeeId}`, type: type?.name || `Type #${form.leaveTypeId}`, year: form.year, balance }, ...list].slice(0, 8));
      setForm({ ...form, balance: '' });
    } catch (err) { setError(getApiError(err)); } finally { setSaving(false); }
  };

  return <div className="stack-lg">
    <div className="toolbar-row"><div className="toolbar-copy"><div className="eyebrow">HR · LEAVE BALANCES</div><h2>Set leave balance</h2><p>Allocate the yearly entitlement for an employee. Saving again for the same employee, type and year updates it.</p></div></div>
    {error && <Alert>{error}</Alert>}
    <section className="panel balance-form-panel">
      <form className="form-stack" onSubmit={submit}>
        <div className="form-grid">
          {SHOW_EMPLOYEE_NAMES
            ? <label className="form-field"><span>Employee</span><select value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}><option value="">Select employee</option>{people.map((p) => <option key={p.id} value={p.id}>{employeeName(p)} (ID {p.id})</option>)}</select></label>
            : <label className="form-field"><span>Employee ID</span><input type="number" min="1" placeholder="employeeId of their login" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} /></label>}
          <label className="form-field"><span>Leave type</span><select value={form.leaveTypeId} onChange={(e) => setForm({ ...form, leaveTypeId: e.target.value })}><option value="">Select leave type</option>{types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
          <label className="form-field"><span>Year</span><input type="number" min="2000" max="9999" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} /></label>
          <label className="form-field"><span>Balance (days)</span><input type="number" min="0" max="999.99" step="0.5" placeholder="e.g. 12" value={form.balance} onChange={(e) => setForm({ ...form, balance: e.target.value })} /></label>
        </div>
        <div className="form-actions"><button className="button button-primary" disabled={saving}><Save size={16} /> {saving ? 'Saving...' : 'Save balance'}</button></div>
      </form>
    </section>
    {updates.length > 0 && <section className="panel table-panel"><div className="panel-heading"><h2>Saved in this session</h2></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>EMPLOYEE</th><th>LEAVE TYPE</th><th>YEAR</th><th>BALANCE</th></tr></thead>
        <tbody>{updates.map((u) => <tr key={u.key}><td className="salary-cell">{u.who}</td><td>{u.type}</td><td>{u.year}</td><td>{formatDays(u.balance)} days</td></tr>)}</tbody></table></div></section>}
  </div>;
}
