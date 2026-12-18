import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mail, MapPin, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

export default function InfoPages() {
  const { pathname } = useLocation();
  const { user, updateProfile } = useAuth();
  const { i18n } = useTranslation();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [shareLocation, setShareLocation] = useState(user?.privacy?.shareLocationWithGroup !== false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  useEffect(() => {
    setShareLocation(user?.privacy?.shareLocationWithGroup !== false);
  }, [user]);

  const savePrivacy = async (value) => {
    setShareLocation(value);
    setSavingPrivacy(true);
    setError('');
    setMessage('');
    try {
      await updateProfile({ privacy: { shareLocationWithGroup: value } });
      setMessage('Privacy preference saved.');
    } catch (requestError) {
      setShareLocation(user?.privacy?.shareLocationWithGroup !== false);
      setError(requestError.response?.data?.message || 'Could not save your privacy preference.');
    } finally {
      setSavingPrivacy(false);
    }
  };

  if (pathname === '/about') return <main className="demo-page info-page">
    <span className="section-kicker"><Sparkles size={14} /> ABOUT EVENTORA</span><h1>Every city. Every experience.</h1>
    <p>Eventora is a community event discovery platform for finding public activities, learning opportunities, health camps, culture, volunteering, and local gatherings across India.</p>
    <section className="info-card"><h2>Built for local discovery</h2><p>Browse approved event listings by category, location, date, and price; find nearby activities on the map; save events; and meet other attendees through opt-in groups.</p><p>Demo listings are marked and are sample records, not official public announcements. Always confirm details with the organizer before attending.</p></section>
    <div className="info-links"><Link to="/explore">Explore events</Link><Link to="/groups">Join With Me</Link><Link to="/contact">Contact</Link></div>
  </main>;

  if (pathname === '/contact') return <main className="demo-page info-page">
    <span className="section-kicker">CONTACT</span><h1>Contact Eventora</h1><p>Contact details below are demonstration placeholders and are not monitored.</p>
    <section className="info-card"><p><Mail /> <b>Demo email:</b> hello@example.invalid</p><p><MapPin /> <b>Demo location:</b> Chennai, Tamil Nadu, India</p><small>Do not send personal or sensitive information to demo contact details.</small></section>
    <form className="event-form contact-demo-form" onSubmit={(event) => { event.preventDefault(); setMessage('Demo only: your message was not sent or stored.'); }}><label>Your name<input required /></label><label>Your email<input type="email" required /></label><label>Message<textarea rows="4" required /></label><button className="primary-action" type="submit">Preview message</button>{message && <p role="status">{message}</p>}</form>
  </main>;

  return <main className="demo-page info-page">
    <span className="section-kicker"><SlidersHorizontal size={14} /> SETTINGS</span><h1>Account settings</h1><p>Manage language, profile, and notification preferences.</p>
    {!user ? <div className="neon-empty"><ShieldCheck /><h3>Sign in to manage settings</h3><Link to="/login">Log in</Link></div> : <>
      <section className="info-card settings-card"><h2>Language</h2><p>Choose the language used for translated navigation and shared interface labels.</p><select value={i18n.language.startsWith('ta') ? 'ta' : 'en'} onChange={async (event) => {
        const language = event.target.value;
        await i18n.changeLanguage(language);
        localStorage.setItem('eventora-language', language);
        try { await api.patch('/auth/profile', { language }); setMessage('Language preference saved.'); setError(''); }
        catch (requestError) { setError(requestError.response?.data?.message || 'Could not save your language preference.'); }
      }} aria-label="Interface language"><option value="en">English</option><option value="ta">தமிழ்</option></select></section>
      <section className="info-card settings-card"><h2>Profile and privacy</h2><p>Your profile is used for event participation and group membership. Demo profiles and contact details are not endorsements.</p><Link to="/profile">Edit your profile</Link><Link to="/saved">Manage saved events</Link></section>
      <section className="info-card settings-card"><h2>Privacy</h2><label className="privacy-toggle"><input type="checkbox" checked={shareLocation} disabled={savingPrivacy} onChange={(event) => savePrivacy(event.target.checked)} /><span>Share my city and state with members of my event groups</span></label><p>Your location is never included in public event listings.</p></section>
      <section className="info-card settings-card"><h2>Notifications</h2><p>Control nearby alerts, event reminders, and group activity notifications.</p><Link to="/notifications">Open notification preferences</Link></section>
    </>}
    {message && <div className="details-message" role="status">{message}</div>}
    {error && <div className="form-error" role="alert">{error}</div>}
  </main>;
}
