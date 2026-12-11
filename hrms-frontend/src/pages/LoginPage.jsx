import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, UsersRound } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiError } from '../services/api';
import { Alert } from '../components/Feedback';
import AuthLayout from '../components/AuthLayout';
import { typedOnly } from '../utils/passwordGuard';

// Sign-in only. Accounts are created by HR or an administrator (Employees > "Create login"),
// so there is no "Create an account" option here.
export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // message sent from the Forgot Password page after a successful reset
  const [success, setSuccess] = useState(location.state?.message || '');

  const warnPaste = () => setError('Pasting is disabled. Please type your password.');

  const submit = async (event) => {
    event.preventDefault(); setError(''); setSuccess(''); setBusy(true);
    try {
      await login({ email: email.trim(), password });
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) { setError(getApiError(err)); }
    finally { setBusy(false); }
  };

  return (
    <AuthLayout>
      <div className="login-icon"><UsersRound size={23}/></div>
      <div className="eyebrow">YOUR WORKSPACE AWAITS</div>
      <h2>Welcome back</h2>
      <p className="login-description">Sign in to continue to your HRMS workspace.</p>
      {error && <Alert>{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}
      <form onSubmit={submit} className="login-form">
        <label className="field-label" htmlFor="email">Email address</label>
        <div className="input-with-icon"><Mail size={17}/><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" autoComplete="email" required /></div>
        <div className="field-label-row"><label className="field-label" htmlFor="password">Password</label><Link to="/forgot-password" className="forgot-link">Forgot password?</Link></div>
        <div className="input-with-icon"><LockKeyhole size={17}/><input id="password" {...typedOnly(warnPaste)} type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password" required /><button type="button" className="password-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
        <button className="button button-primary login-submit" type="submit" disabled={busy}>{busy ? 'Please wait...' : 'Sign in to workspace'}<ArrowRight size={17}/></button>
      </form>
      <div className="auth-switch">Need access? Your account is created by HR or your administrator.</div>
      <div className="login-note"><ShieldCheck size={15}/> Your session is stored for this browser tab.</div>
    </AuthLayout>
  );
}
