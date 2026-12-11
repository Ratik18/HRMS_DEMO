import { ArrowUpRight, CalendarPlus, CircleUserRound, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Landing page for the EMPLOYEE role (the company-wide dashboard is for HR/Admin).
export default function EmployeeHomePage() {
  const { user } = useAuth();
  const name = user?.email?.split('@')[0] || 'there';
  return <div className="stack-lg">
    <section className="welcome-banner">
      <div><div className="banner-kicker">WELCOME BACK</div><h2>Hello, {name}.</h2><p>Mark your attendance, check your leave balance and see your onboarding progress.</p>
        <div className="banner-actions"><Link to="/attendance" className="button button-light">Mark attendance <ArrowUpRight size={16} /></Link><Link to="/leave" className="banner-link">Apply for leave</Link></div></div>
      <div className="banner-art"><div className="banner-ring ring-one" /><div className="banner-ring ring-two" /><div className="banner-ring ring-three" /><div className="banner-star star-a">✳</div><div className="banner-star star-b">✦</div></div>
    </section>
    <section className="quick-actions"><div><div className="eyebrow">KEEP THINGS MOVING</div><h2>Quick actions</h2></div>
      <div className="quick-action-grid">
        <QuickAction icon={Clock} title="Mark attendance" description="Check in or out for today" to="/attendance" />
        <QuickAction icon={CalendarPlus} title="Apply for leave" description="Request time off" to="/leave" />
        <QuickAction icon={CircleUserRound} title="My profile" description="Details and onboarding tasks" to="/profile" />
      </div></section>
  </div>;
}

function QuickAction({ icon: Icon, title, description, to }) {
  return <Link to={to} className="quick-action"><span className="quick-icon"><Icon size={19} /></span><span><strong>{title}</strong><small>{description}</small></span><ArrowUpRight size={16} className="quick-arrow" /></Link>;
}
