import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={dashboardFor(user.role)} replace />;

  function dashboardFor(role) {
    if (role === 'admin') return '/admin';
    if (role === 'organizer') return '/organizer';
    return '/profile';
  }

  const validate = () => {
    const nextErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = 'Enter a valid email address.';
    if (!form.password) nextErrors.password = 'Password is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const authenticatedUser = await login(form);
      const destination = location.state?.from?.pathname || dashboardFor(authenticatedUser.role);
      navigate(destination, { replace: true });
    } catch (error) {
      setServerError(error.response?.data?.message || 'Unable to log in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-visual" aria-hidden="true">
        <div className="auth-orb"><Sparkles /></div>
        <span className="auth-spark auth-spark-one">✦</span>
        <span className="auth-spark auth-spark-two">✦</span>
        <div>
          <span>Every City. Every Activity.</span>
          <h2>Discover more.<br />Belong everywhere.</h2>
          <p>Activities, communities and opportunities across India, in one place.</p>
        </div>
      </section>
      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit} noValidate>
          <div className="auth-heading"><span className="auth-icon"><LockKeyhole /></span><div><span className="section-kicker">Welcome back</span><h1>Log in to Eventora</h1></div></div>
          {serverError && <div className="form-error" role="alert">{serverError}</div>}
          <label>
            Email address
            <div className={errors.email ? 'auth-input error' : 'auth-input'}><Mail /><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" autoComplete="email" /></div>
            {errors.email && <span className="field-error">{errors.email}</span>}
          </label>
          <label>
            Password
            <div className={errors.password ? 'auth-input error' : 'auth-input'}><LockKeyhole /><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Enter your password" autoComplete="current-password" /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff /> : <Eye />}</button></div>
            {errors.password && <span className="field-error">{errors.password}</span>}
          </label>
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? <><span className="loading-spinner" /> Signing in...</> : 'Log in'}</button>
          <p className="auth-switch">New to Eventora? <Link to="/register">Create an account</Link></p>
        </form>
      </section>
    </main>
  );
}
