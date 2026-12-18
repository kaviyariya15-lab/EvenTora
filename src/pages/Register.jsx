import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Building2, Eye, EyeOff, LockKeyhole, Mail, MapPin, Sparkles, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'user', city: '', district: '', state: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'organizer' ? '/organizer' : '/profile'} replace />;

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (form.password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const authenticatedUser = await register({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        city: form.city,
        district: form.district,
        state: form.state
      });
      navigate(authenticatedUser.role === 'organizer' ? '/organizer' : '/profile', { replace: true });
    } catch (error) {
      setServerError(error.response?.data?.message || 'Unable to create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page register-page">
      <section className="auth-visual" aria-hidden="true">
        <div className="auth-orb"><Sparkles /></div>
        <span className="auth-spark auth-spark-one">✦</span><span className="auth-spark auth-spark-two">✦</span>
        <div><span>Join the community</span><h2>Create, discover.<br />Make a difference.</h2><p>Find public activities or organize verified events for people across India.</p></div>
      </section>
      <section className="auth-panel">
        <form className="auth-card register-card" onSubmit={submit} noValidate>
          <div className="auth-heading"><span className="auth-icon"><UserRound /></span><div><span className="section-kicker">Create account</span><h1>Join Eventora</h1></div></div>
          {serverError && <div className="form-error" role="alert">{serverError}</div>}
          <div className="role-picker" aria-label="Account role">
            <button type="button" className={form.role === 'user' ? 'active' : ''} onClick={() => setForm({ ...form, role: 'user' })}><UserRound /> Normal user</button>
            <button type="button" className={form.role === 'organizer' ? 'active' : ''} onClick={() => setForm({ ...form, role: 'organizer' })}><Building2 /> Event organizer</button>
          </div>
          <label>Full name<div className={errors.name ? 'auth-input error' : 'auth-input'}><UserRound /><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" autoComplete="name" /></div>{errors.name && <span className="field-error">{errors.name}</span>}</label>
          <label>Email address<div className={errors.email ? 'auth-input error' : 'auth-input'}><Mail /><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" autoComplete="email" /></div>{errors.email && <span className="field-error">{errors.email}</span>}</label>
          <div className="auth-grid">
            <label>City<div className="auth-input"><MapPin /><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" /></div></label>
            <label>District<div className="auth-input"><MapPin /><input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} placeholder="District" /></div></label>
            <label>State<div className="auth-input"><MapPin /><input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State" /></div></label>
          </div>
          <label>Password<div className={errors.password ? 'auth-input error' : 'auth-input'}><LockKeyhole /><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimum 8 characters" autoComplete="new-password" /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff /> : <Eye />}</button></div>{errors.password && <span className="field-error">{errors.password}</span>}</label>
          <label>Confirm password<div className={errors.confirmPassword ? 'auth-input error' : 'auth-input'}><LockKeyhole /><input type={showPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} placeholder="Re-enter password" autoComplete="new-password" /></div>{errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}</label>
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? <><span className="loading-spinner" /> Creating account...</> : 'Create account'}</button>
          <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
        </form>
      </section>
    </main>
  );
}
