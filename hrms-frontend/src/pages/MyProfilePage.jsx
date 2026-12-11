import { useEffect, useState } from 'react';
import { Check, Circle } from 'lucide-react';
import { Alert, EmptyState, Loading } from '../components/Feedback';
import { employeeService, onboardingService } from '../services/employeeService';
import { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { employeeName, formatCurrency, formatDate, initials } from '../utils/format';

// Read-only: the logged-in person's own employee record and onboarding tasks.
export default function MyProfilePage() {
  const { user, role, roles, employeeId, canManage } = useAuth();
  const [profile, setProfile] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notLinked, setNotLinked] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const me = await employeeService.me();
        if (!alive) return;
        setProfile(me.data);
        try {
          const list = await onboardingService.listForEmployee(me.data.id);
          if (alive) setTasks(Array.isArray(list.data) ? list.data : []);
        } catch (err) { if (alive) setError(getApiError(err)); }
      } catch (err) {
        if (!alive) return;
        if (err?.response?.status === 404) setNotLinked(true); else setError(getApiError(err));
      } finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, []);

  const accessCard = <section className="panel access-card">
    <div className="eyebrow">SIGNED IN AS</div>
    <div className="profile-grid">
      <div className="profile-field"><span>Email</span><strong>{user?.email}</strong></div>
      <div className="profile-field"><span>Role</span><strong>{roles.length ? roles.join(', ') : 'No role in token'}</strong></div>
      <div className="profile-field"><span>Employee ID in token</span><strong>{employeeId ?? 'Not set'}</strong></div>
    </div>
    <p className="hint-text access-note">{canManage
      ? 'HR/Admin: you also see Employees, Departments, Designations, Onboarding, Attendance admin, Leave approvals, Leave balances and Leave types in the sidebar.'
      : 'Employee: you see your own profile, attendance and leave. HR/Admin screens appear only for accounts whose role is HR or ADMIN.'}</p>
  </section>;

  if (loading) return <section className="panel"><Loading label="Loading your profile..." /></section>;
  if (notLinked) return <div className="stack-lg">{accessCard}<section className="panel"><EmptyState title="No employee profile linked" description={`Your account (${user?.email}) has no employee record yet. Ask HR to create one using the same email address.`} /></section></div>;

  const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
  const fields = profile ? [
    ['Email', profile.email], ['Phone', profile.phone || '—'], ['Department', profile.department?.name || profile.departmentName || '—'],
    ['Designation', profile.designation?.title || profile.designationTitle || '—'], ['Date of joining', formatDate(profile.dateOfJoining)], ['Salary', formatCurrency(profile.salary)],
  ] : [];

  return <div className="stack-lg">
    {accessCard}
    {error && <Alert>{error}</Alert>}
    {profile && <section className="panel profile-card">
      <div className="profile-head"><div className="avatar avatar-profile">{initials(employeeName(profile))}</div>
        <div><h2>{employeeName(profile)}</h2><p>{profile.designation?.title || profile.designationTitle || 'Team member'}{role ? ` · ${role}` : ''}</p></div>
        <span className={`status-badge status-${String(profile.status || 'unknown').toLowerCase()}`}>{String(profile.status || 'Unknown').replace('_', ' ')}</span></div>
      <div className="profile-grid">{fields.map(([label, value]) => <div className="profile-field" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    </section>}
    {profile && <section className="panel tasks-panel">
      <div className="panel-heading"><div><div className="eyebrow">MY ONBOARDING</div><h2>Onboarding tasks <span className="count-chip">{completed}/{tasks.length}</span></h2></div></div>
      {tasks.length ? <div className="task-list">{tasks.map((task) => <div className="task-row" key={task.id}>
        <div className={`task-check task-${String(task.status).toLowerCase()}`}>{task.status === 'COMPLETED' ? <Check size={16} /> : <Circle size={13} />}</div>
        <div className="task-copy"><strong>{task.taskName}</strong><span>{task.description || 'No additional details'}</span></div>
        <span className={`status-badge status-${String(task.status).toLowerCase()}`}>{String(task.status).replace('_', ' ')}</span></div>)}</div>
        : <EmptyState title="No onboarding tasks" description="HR hasn’t assigned any onboarding tasks to you." />}
    </section>}
  </div>;
}
