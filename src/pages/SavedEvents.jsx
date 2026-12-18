import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CalendarDays, MapPin, Search, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatEventDate } from '../utils/eventDate';

export default function SavedEvents() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    api.get('/users/saved-events').then(({ data }) => setEvents(data))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load saved events.'))
      .finally(() => setLoading(false));
  };
  useEffect(() => { if (user) load(); }, [user]);

  const categories = useMemo(() => [...new Set(events.map((event) => event.category).filter(Boolean))].sort(), [events]);
  const visibleEvents = events.filter((event) => {
    const matchesText = `${event.title} ${event.city} ${event.state}`.toLowerCase().includes(query.toLowerCase());
    return matchesText && (!category || event.category === category);
  });

  const remove = async (eventId) => {
    setError('');
    try {
      await api.delete(`/events/${eventId}/save`);
      setEvents((current) => current.filter((event) => event._id !== eventId));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to remove the saved event.');
    }
  };

  return (
    <main className="demo-page">
      <header className="demo-page-heading"><span className="section-kicker">YOUR COLLECTION</span><h1>Saved events</h1><p>Keep the events you want to come back to in one place.</p></header>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="saved-filters"><label><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search saved events" /></label><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category"><option value="">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></div>
      {loading ? <div className="event-neon-grid"><div className="neon-skeleton" /><div className="neon-skeleton" /><div className="neon-skeleton" /></div> : visibleEvents.length ? <div className="event-neon-grid">{visibleEvents.map((event) => <article className="neon-event-card" key={event._id}>
        <Link className="event-image" to={`/events/${event._id}`}><img src={event.images?.[0] || '/favicon.svg'} alt={event.title} /><span className="event-category">{event.category}</span></Link>
        <div className="event-card-content"><p className="event-date"><CalendarDays size={14} /> {formatEventDate(event.startDate)}</p><h3><Link to={`/events/${event._id}`}>{event.title}</Link></h3><p className="event-location"><MapPin size={14} /> {[event.city, event.state].filter(Boolean).join(', ')}</p><button className="saved-remove" type="button" onClick={() => remove(event._id)}><Trash2 size={15} /> Remove from saved</button></div>
      </article>)}</div> : <div className="neon-empty"><Bookmark /><h3>{events.length ? 'No matching saved events' : 'No saved events yet'}</h3><p>{events.length ? 'Adjust the search or category filter.' : 'Save an event from its details page and it will appear here.'}</p><Link to="/explore">Explore events</Link></div>}
    </main>
  );
}
