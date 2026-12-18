import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Activity, CalendarDays, CheckCircle2, Clock3, Eye, Plus, UserRound, XCircle } from 'lucide-react';
import { api } from '../services/api';

const cards = [
  ['submitted', 'Submitted events', CalendarDays],
  ['approved', 'Approved', CheckCircle2],
  ['pending', 'Pending review', Clock3],
  ['rejected', 'Rejected', XCircle],
  ['registrations', 'Group registrations', UserRound],
  ['eventViews', 'Event views', Eye]
];

export default function OrganizerDashboard() {
  const [params] = useSearchParams();
  const organizerId = params.get('organizerId');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeMetric, setActiveMetric] = useState('submitted');
  const [selectedEvent, setSelectedEvent] = useState(null);

  useEffect(() => {
    api.get('/organizer/dashboard', { params: organizerId ? { organizerId } : undefined }).then(({ data: result }) => setData(result))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load the organizer dashboard.'))
      .finally(() => setLoading(false));
  }, [organizerId]);

  if (loading) return <main className="demo-page"><div className="neon-skeleton" /></main>;
  const metricEvents = (data?.recentEvents || [])
    .filter((event) => !['approved', 'pending', 'rejected'].includes(activeMetric) || event.verificationStatus === activeMetric)
    .sort((first, second) => activeMetric === 'registrations'
      ? second.registrations - first.registrations
      : activeMetric === 'eventViews' ? second.viewCount - first.viewCount : 0);
  const activityTitle = {
    submitted: 'Recent submissions',
    approved: 'Approved submissions',
    pending: 'Pending submissions',
    rejected: 'Rejected submissions',
    registrations: 'Events with the most group registrations',
    eventViews: 'Most viewed events'
  }[activeMetric];

  return (
    <main className="demo-page">
      <header className="demo-page-heading dashboard-heading">
        <div><span className="section-kicker">ORGANIZER WORKSPACE</span><h1>{organizerId ? 'Organizer submissions' : 'Your event dashboard'}</h1><p>{data?.organizer?.name ? `${data.organizer.name} · ${data.organizer.email}` : 'Submission totals and review status'}</p></div>
        {!organizerId && <Link className="primary-action" to="/events/new"><Plus size={17} /> Submit an event</Link>}
      </header>
      {error && <div className="form-error" role="alert">{error}</div>}
      {data && <>
        <section className="dashboard-stat-grid">{cards.map(([key, label, Icon]) => <button className="dashboard-stat dashboard-stat-button" type="button" key={key} onClick={() => setActiveMetric(key)} aria-label={`View ${label.toLowerCase()}`}><Icon /><span>{label}</span><b>{data[key] ?? 0}</b></button>)}</section>
        <div className="dashboard-note"><Eye size={16} /><span>Demo event view counts are sample data; opening an event details page increments its view total.</span></div>
        <section className="dashboard-section"><div className="section-title-row"><div><span className="section-kicker">YOUR SUBMISSIONS</span><h2>{activityTitle}</h2></div><Link to="/events/new"><Plus size={15} /> New event</Link></div>
          {metricEvents.length ? <div className="dashboard-list">{metricEvents.map((event) => <article className="dashboard-list-row" key={event._id}><CalendarDays /><div><b>{event.title}</b><span>{event.category} · {[event.city, event.state].filter(Boolean).join(', ')} · {event.viewCount || 0} views · {event.registrations} group registrations</span></div><span className={`status-chip ${event.verificationStatus}`}>{event.verificationStatus}</span><button type="button" onClick={() => setSelectedEvent(event)}>View details</button>{event.verificationStatus === 'approved' && <Link to={`/events/${event._id}`}>Open event</Link>}</article>)}</div> : <div className="neon-empty"><Activity /><h3>No matching submissions</h3><p>Your submitted events and their review status will appear here.</p><Link to="/events/new">Create your first event</Link></div>}
        </section>
      </>}
      {selectedEvent && <div className="modal-backdrop" role="presentation" onClick={() => setSelectedEvent(null)}><section className="profile-modal admin-user-modal" role="dialog" aria-modal="true" aria-label="Submission details" onClick={(event) => event.stopPropagation()}><button type="button" className="modal-close" onClick={() => setSelectedEvent(null)} aria-label="Close submission details"><XCircle /></button><h2>{selectedEvent.title}</h2><p>{selectedEvent.category} · {selectedEvent.verificationStatus}</p><p>{[selectedEvent.location, selectedEvent.address, selectedEvent.city, selectedEvent.district, selectedEvent.state].filter(Boolean).join(', ')}</p><p>{selectedEvent.description || 'No description provided.'}</p><p>{selectedEvent.startDate ? new Date(selectedEvent.startDate).toLocaleString() : 'Date not provided'} · {selectedEvent.viewCount || 0} views · {selectedEvent.registrations} group registrations</p>{selectedEvent.verificationStatus === 'approved' && <Link to={`/events/${selectedEvent._id}`}>Open public event</Link>}</section></div>}
    </main>
  );
}
