import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, CalendarDays, LogOut, Mail, MapPin, Phone, Settings, Users, Bell, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { useTranslation } from 'react-i18next';

export default function Profile() {
  const { user, logout, updateProfile } = useAuth();
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({});
  const [saved, setSaved] = useState([]);
  const [groups, setGroups] = useState({ hosted: [], joined: [], pending: [] });
  const [joinedEvents, setJoinedEvents] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [notifications, setNotifications] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const reportLoadError = (requestError) => setError(requestError.response?.data?.message || 'Some profile information could not be loaded.');

  useEffect(() => {
    if (!user) return;
    setForm({ name: user.name || '', phone: user.phone || '', profileImage: user.profileImage || '', city: user.city || '', district: user.district || '', state: user.state || '', language: user.language || 'en', interests: user.interests || [] });
    api.get('/users/saved-events').then(({ data }) => setSaved(data)).catch(reportLoadError);
    api.get('/users/my-groups').then(({ data }) => setGroups(data)).catch(reportLoadError);
    api.get('/users/joined-events').then(({ data }) => setJoinedEvents(data)).catch(reportLoadError);
    api.get('/notifications').then(({ data }) => setNotifications(data.unreadCount || 0)).catch(reportLoadError);
    if (user.role === 'organizer' || user.role === 'admin') api.get('/organizer/events').then(({ data }) => setSubmissions(data)).catch(reportLoadError);
  }, [user]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await updateProfile(form);
      await i18n.changeLanguage(form.language);
      localStorage.setItem('eventora-language', form.language);
      setSuccess('Profile saved.');
      setEdit(false);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  if (!user) return null;
  return (
    <main className="profile-page">
      <header className="profile-hero">
        <div className="profile-avatar">{user.profileImage ? <img src={user.profileImage} alt="" /> : user.name?.charAt(0).toUpperCase()}</div>
        <div><span className="section-kicker">MY ACCOUNT</span><h1>{user.name}</h1><p><Mail size={14} /> {user.email}</p></div>
        <button type="button" className="profile-edit" onClick={() => setEdit(!edit)}><Settings size={16} /> {edit ? 'Cancel' : 'Edit profile'}</button>
      </header>
      {edit && (
        <form className="profile-edit-panel" onSubmit={saveProfile}>
          {error && <div className="form-error">{error}</div>}
          <label>Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
          <label>Profile image URL<input value={form.profileImage} onChange={(event) => setForm({ ...form, profileImage: event.target.value })} /></label>
          <label>City<input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></label>
          <label>District<input value={form.district} onChange={(event) => setForm({ ...form, district: event.target.value })} /></label>
          <label>State<input value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} /></label>
          <label>Preferred language<select value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })}><option value="en">English</option><option value="ta">Tamil</option></select></label>
          <label>Interests (comma separated)<input value={form.interests.join(', ')} onChange={(event) => setForm({ ...form, interests: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) })} /></label>
          <button className="profile-save" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</button>
        </form>
      )}
      {success && <div className="details-message" role="status">{success}</div>}
      {error && !edit && <div className="form-error" role="alert">{error}</div>}
      <section className="profile-details">
        <div><Phone /><span><b>Phone</b>{user.phone || 'Not provided'}</span></div>
        <div><MapPin /><span><b>Location</b>{[user.city, user.district, user.state].filter(Boolean).join(', ') || 'Not provided'}</span></div>
        <div><span><b>Language</b>{user.language === 'ta' ? 'Tamil' : 'English'}</span></div>
      </section>
      <section className="profile-details"><div><Bell /><span><b>Notifications</b>{notifications} unread</span><Link to="/notifications">Manage</Link></div><div><Settings /><span><b>Account preferences</b>Language and privacy settings</span><Link to="/settings">Open settings</Link></div></section>
      <section className="profile-section">
        <div className="section-title-row"><div><span className="section-kicker">COLLECTION</span><h2>Saved events</h2></div><span>{saved.length}</span></div>
        {saved.length ? <div className="profile-event-grid">{saved.map((event) => <Link className="profile-mini-card" to={`/events/${event._id}`} key={event._id}><Bookmark /><div><strong>{event.title}</strong><span>{event.district || event.city}, {event.state}</span></div></Link>)}</div> : <div className="neon-empty"><Bookmark /><h3>No saved events</h3><p>Save events to find them here.</p></div>}
      </section>
      {(user.role === 'organizer' || user.role === 'admin') && <section className="profile-section">
        <div className="section-title-row"><div><span className="section-kicker">ORGANIZER</span><h2>My event submissions</h2></div><Link to="/organizer">Dashboard</Link></div>
        {submissions.length ? <div className="profile-event-grid">{submissions.map((event) => <Link className="profile-mini-card" to={event.verificationStatus === 'approved' ? `/events/${event._id}` : '/organizer'} key={event._id}><Building2 /><div><strong>{event.title}</strong><span>{event.verificationStatus}</span></div></Link>)}</div> : <div className="neon-empty"><Building2 /><h3>No submissions yet</h3><p>Your event submissions will appear here.</p><Link to="/events/new">Submit an event</Link></div>}
      </section>}
      <section className="profile-section">
        <div className="section-title-row"><div><span className="section-kicker">PARTICIPATION</span><h2>Joined events</h2></div><span>{joinedEvents.length}</span></div>
        {joinedEvents.length ? <div className="profile-event-grid">{joinedEvents.map((event) => <Link className="profile-mini-card" to={`/events/${event._id}`} key={event._id}><CalendarDays /><div><strong>{event.title}</strong><span>{event.district || event.city}, {event.state}</span></div></Link>)}</div> : <div className="neon-empty"><CalendarDays /><h3>No joined events</h3><p>Join a community group to participate.</p></div>}
      </section>
      <section className="profile-section">
        <div className="section-title-row"><div><span className="section-kicker">COMMUNITY</span><h2>My groups</h2></div><span>{groups.hosted.length + groups.joined.length + groups.pending.length}</span></div>
        {groups.hosted.length || groups.joined.length || groups.pending.length ? <div className="profile-event-grid">
          {[...groups.hosted.map((group) => ({ ...group, relation: 'Host' })), ...groups.joined.map((membership) => ({ ...membership.group, relation: 'Joined' })), ...groups.pending.map((membership) => ({ ...membership.group, relation: 'Pending' }))].filter((group) => group && group.title).map((group) => <Link className="profile-mini-card" to={`/groups?event=${group.event?._id || group.event}`} key={group._id}><Users /><div><strong>{group.title}</strong><span>{group.relation}</span></div></Link>)}
        </div> : <div className="neon-empty"><Users /><h3>No groups yet</h3><p>Create or request to join a Join With Me group.</p></div>}
      </section>
      <button className="profile-logout" type="button" onClick={handleLogout}><LogOut /> Log out</button>
    </main>
  );
}
