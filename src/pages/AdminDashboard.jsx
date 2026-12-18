import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, BadgeCheck, Ban, Bell, CalendarDays, Check, FolderCog, Flag, Plus, Users, X } from 'lucide-react';
import { api } from '../services/api';

const statisticCards = [
  ['users', 'Users', Users], ['organizers', 'Organizers', FolderCog], ['events', 'Events', CalendarDays],
  ['approved', 'Approved', BadgeCheck], ['pending', 'Pending', Bell], ['rejected', 'Rejected', Ban],
  ['categories', 'Categories', FolderCog], ['groups', 'Groups', Users], ['reports', 'Reports', Flag],
  ['notifications', 'Notifications', Bell], ['eventViews', 'Event views', Activity], ['openReports', 'Open reports', Flag]
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState([]);
  const [tab, setTab] = useState('events');
  const [records, setRecords] = useState([]);
  const [eventRecords, setEventRecords] = useState([]);
  const [categoryName, setCategoryName] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userFilter, setUserFilter] = useState('all');
  const [eventFilter, setEventFilter] = useState('all');
  const [reportFilter, setReportFilter] = useState('all');

  const loadDashboard = async () => {
    const [statsResult, pendingResult] = await Promise.all([api.get('/admin/dashboard'), api.get('/admin/pending-events')]);
    setStats(statsResult.data);
    setPending(pendingResult.data);
  };

  const loadTab = async (selected) => {
    setTab(selected);
    setError('');
    if (selected === 'events') return;
    const urls = { users: '/admin/users', categories: '/admin/categories', reports: '/admin/reports' };
    try {
      const { data } = await api.get(urls[selected]);
      setRecords(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || `Unable to load ${selected}.`);
    }
  };

  const loadEventRecords = async (filter = 'all') => {
    setTab('events');
    setEventFilter(filter);
    setError('');
    try {
      const { data } = await api.get('/admin/events', {
        params: {
          status: ['pending', 'approved', 'rejected'].includes(filter) ? filter : 'all',
          sort: filter === 'eventViews' ? 'views' : undefined
        }
      });
      setEventRecords(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load events.');
    }
  };

  useEffect(() => {
    loadDashboard().catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load the admin dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  const moderate = async (eventId, decision) => {
    setError('');
    try {
      await api.patch(`/admin/events/${eventId}/${decision}`);
      setMessage(`Event ${decision === 'approve' ? 'approved' : 'rejected'}.`);
      await loadDashboard();
      await loadEventRecords(eventFilter);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update the event.');
    }
  };

  const addCategory = async (event) => {
    event.preventDefault();
    try {
      await api.post('/admin/categories', { name: categoryName });
      setCategoryName('');
      setMessage('Category added.');
      await loadTab('categories');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to add category.');
    }
  };

  const updateCategory = async (category) => {
    try {
      await api.patch(`/admin/categories/${category._id}`, { isActive: !category.isActive });
      await loadTab('categories');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update category.');
    }
  };

  const updateReport = async (report, status) => {
    try {
      await api.patch(`/admin/reports/${report._id}`, { status });
      await loadTab('reports');
      await loadDashboard();
      setMessage(`Report marked ${status}.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update report.');
    }
  };

  const openStatistic = (key) => {
    if (key === 'groups') return navigate('/groups');
    if (key === 'notifications') return navigate('/notifications');
    if (key === 'categories') return loadTab('categories');
    if (key === 'reports' || key === 'openReports') {
      setReportFilter(key === 'openReports' ? 'pending' : 'all');
      return loadTab('reports');
    }
    if (key === 'users' || key === 'organizers') {
      setUserFilter(key);
      return loadTab('users');
    }
    return loadEventRecords(key === 'events' ? 'all' : key);
  };

  const filteredUsers = records.filter((user) => userFilter !== 'organizers' || user.role === 'organizer');
  const filteredReports = records.filter((report) => reportFilter !== 'pending' || report.status === 'pending');

  if (loading) return <main className="demo-page"><div className="neon-skeleton" /></main>;
  return (
    <main className="demo-page">
      <header className="demo-page-heading"><span className="section-kicker">ADMINISTRATION</span><h1>Eventora control center</h1><p>Live totals and moderation data from the connected database.</p></header>
      {error && <div className="form-error" role="alert">{error}</div>}
      {message && <div className="details-message" role="status">{message}</div>}
      {stats && <section className="dashboard-stat-grid admin-stat-grid">{statisticCards.map(([key, label, Icon]) => <button className="dashboard-stat dashboard-stat-button" type="button" key={key} onClick={() => openStatistic(key)} aria-label={`View ${label.toLowerCase()}`}><Icon /><span>{label}</span><b>{stats[key] ?? 0}</b></button>)}</section>}
      <nav className="dashboard-tabs" aria-label="Admin sections">{['events', 'users', 'categories', 'reports'].map((item) => <button key={item} type="button" className={tab === item ? 'active' : ''} onClick={() => {
        if (item === 'events') return loadEventRecords('all');
        if (item === 'users') setUserFilter('all');
        if (item === 'reports') setReportFilter('all');
        return loadTab(item);
      }}>{item}</button>)}</nav>
      {tab === 'events' && <section className="dashboard-section"><div className="section-title-row"><div><span className="section-kicker">MODERATION QUEUE</span><h2>Pending events</h2></div><span>{pending.length} to review</span></div>
        {eventFilter === 'all' && (pending.length ? <div className="dashboard-list">{pending.map((event) => <article className="dashboard-list-row" key={event._id}><CalendarDays /><div><b>{event.title}</b><span>{event.category} · {[event.city, event.state].filter(Boolean).join(', ')}</span></div><Link to={`/events/${event._id}`}>View event</Link><button type="button" onClick={() => moderate(event._id, 'approve')} aria-label={`Approve ${event.title}`}><Check size={16} /> Approve</button><button type="button" onClick={() => moderate(event._id, 'reject')} aria-label={`Reject ${event.title}`}><X size={16} /> Reject</button></article>)}</div> : <div className="neon-empty"><BadgeCheck /><h3>Queue is clear</h3><p>There are no pending events to moderate.</p></div>)}
        {eventFilter === 'all' && eventRecords.length === 0 && <div className="dashboard-section"><h2>Recent event activity</h2>{stats?.recentEvents?.length ? <div className="dashboard-list">{stats.recentEvents.map((event) => <article className="dashboard-list-row" key={event._id}><Activity /><div><b>{event.title}</b><span>{new Date(event.createdAt).toLocaleString()} · {event.viewCount || 0} views</span></div><span className={`status-chip ${event.verificationStatus}`}>{event.verificationStatus}</span><Link to={`/events/${event._id}`}>View</Link></article>)}</div> : <p className="dashboard-note">No event activity yet.</p>}</div>}
        {(eventFilter !== 'all' || eventRecords.length > 0) && <div className="dashboard-section"><h2>{eventFilter === 'eventViews' ? 'Most viewed events' : eventFilter === 'all' ? 'All events' : `${eventFilter} events`}</h2>{eventRecords.length ? <div className="dashboard-list">{eventRecords.map((event) => <article className="dashboard-list-row" key={event._id}><Activity /><div><b>{event.title}</b><span>{event.category} · {[event.city, event.state].filter(Boolean).join(', ')} · {event.viewCount || 0} views</span></div><span className={`status-chip ${event.verificationStatus}`}>{event.verificationStatus}</span><Link to={`/events/${event._id}`}>View</Link>{event.verificationStatus === 'pending' && <><button type="button" onClick={() => moderate(event._id, 'approve')} aria-label={`Approve ${event.title}`}><Check size={16} /> Approve</button><button type="button" onClick={() => moderate(event._id, 'reject')} aria-label={`Reject ${event.title}`}><X size={16} /> Reject</button></>}</article>)}</div> : <p className="dashboard-note">No events match this view.</p>}</div>}
      </section>}
      {tab === 'users' && <section className="dashboard-section"><h2>{userFilter === 'organizers' ? 'Manage organizers' : 'Users and organizers'}</h2>{filteredUsers.length ? <div className="dashboard-list">{filteredUsers.map((user) => <article className="dashboard-list-row" key={user._id}><Users /><div><b>{user.name}</b><span>{user.email} · {[user.city, user.state].filter(Boolean).join(', ') || 'Location not set'}</span></div><span className="status-chip">{user.role}</span><button type="button" onClick={() => setSelectedUser(user)}>View user</button>{user.role === 'organizer' && <Link to={`/organizer?organizerId=${user._id}`}>View submissions</Link>}</article>)}</div> : <div className="neon-empty"><Users /><h3>No user records</h3><p>Users appear here after registering.</p></div>}</section>}
      {tab === 'categories' && <section className="dashboard-section"><h2>Manage categories</h2><form className="inline-admin-form" onSubmit={addCategory}><input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="New category name" required /><button type="submit"><Plus size={16} /> Add category</button></form>{records.length ? <div className="dashboard-list">{records.map((category) => <article className="dashboard-list-row" key={category._id}><FolderCog /><div><b>{category.name}</b><span>/{category.slug}</span></div><span className="status-chip">{category.isActive ? 'active' : 'inactive'}</span><button type="button" onClick={() => updateCategory(category)}>{category.isActive ? 'Deactivate' : 'Activate'}</button></article>)}</div> : <div className="neon-empty"><FolderCog /><h3>No categories found</h3><p>Add a category to start organizing events.</p></div>}</section>}
      {tab === 'reports' && <section className="dashboard-section"><h2>{reportFilter === 'pending' ? 'Open event reports' : 'Event reports'}</h2>{filteredReports.length ? <div className="dashboard-list">{filteredReports.map((report) => <article className="dashboard-list-row" key={report._id}><Flag /><div><b>{report.event?.title || 'Event removed'} · {report.reason}</b><span>Reported by {report.reporter?.name || 'Unknown'} · {report.status}</span></div>{report.event?._id && <Link to={`/events/${report.event._id}`}>View event</Link>}{report.status === 'pending' && <><button type="button" onClick={() => updateReport(report, 'reviewed')}>Mark reviewed</button><button type="button" onClick={() => updateReport(report, 'dismissed')}>Dismiss</button></>}</article>)}</div> : <div className="neon-empty"><Activity /><h3>No reports</h3><p>New event reports will appear here for review.</p></div>}</section>}
      {selectedUser && <div className="modal-backdrop" role="presentation" onClick={() => setSelectedUser(null)}><section className="profile-modal admin-user-modal" role="dialog" aria-modal="true" aria-label="User details" onClick={(event) => event.stopPropagation()}><button type="button" className="modal-close" onClick={() => setSelectedUser(null)} aria-label="Close user details"><X /></button><h2>{selectedUser.name}</h2><p>{selectedUser.email}</p><p>{selectedUser.role} · {selectedUser.isActive ? 'Active' : 'Inactive'}</p><p>{[selectedUser.city, selectedUser.state].filter(Boolean).join(', ') || 'Location not set'}</p><small>Joined {new Date(selectedUser.createdAt).toLocaleDateString()}</small></section></div>}
    </main>
  );
}
