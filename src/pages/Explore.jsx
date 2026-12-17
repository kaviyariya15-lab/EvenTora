import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, MapPin, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../services/api';

const categories = ['Education and Career', 'Health and Awareness', 'Technology and Workshops', 'Sports and Fitness', 'Music and Culture', 'Community and Volunteering', 'Government Awareness'];

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState(params.get('search') || '');
  const [state, setState] = useState(params.get('state') || '');
  const [district, setDistrict] = useState(params.get('district') || '');
  const [category, setCategory] = useState(params.get('category') || '');
  const [free, setFree] = useState(params.get('free') === 'true');

  useEffect(() => {
    api.get('/districts/states').then(({ data }) => setStates(data)).catch(() => setStates([]));
  }, []);

  useEffect(() => {
    if (!state) {
      setDistricts([]);
      setDistrict('');
      return;
    }
    api.get('/districts', { params: { state } })
      .then(({ data }) => setDistricts(data))
      .catch(() => setDistricts([]));
  }, [state]);

  useEffect(() => {
    setLoading(true);
    api.get('/events', { params: {
      page: params.get('page') || 1,
      limit: 12,
      search: params.get('search') || undefined,
      state: params.get('state') || undefined,
      district: params.get('district') || undefined,
      category: params.get('category') || undefined,
      free: params.get('free') || undefined
    } }).then(({ data }) => {
      setEvents(data.events || []);
      setMeta({ page: data.page, pages: data.pages, total: data.total });
    }).catch(() => {
      setEvents([]);
      setMeta({ page: 1, pages: 1, total: 0 });
    }).finally(() => setLoading(false));
  }, [params]);

  const applyFilters = (event) => {
    event.preventDefault();
    const next = new URLSearchParams();
    if (search) next.set('search', search);
    if (state) next.set('state', state);
    if (district) next.set('district', district);
    if (category) next.set('category', category);
    if (free) next.set('free', 'true');
    setParams(next);
  };

  const changePage = (page) => {
    const next = new URLSearchParams(params);
    next.set('page', String(page));
    setParams(next);
  };

  return (
    <main className="discover-page">
      <header className="discover-header">
        <div><span className="section-kicker">EXPLORE INDIA</span><h1>Find activities by location</h1></div>
        <form className="filter-bar district-filter-bar" onSubmit={applyFilters}>
          <label><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search events" /></label>
          <select value={state} onChange={(event) => { setState(event.target.value); setDistrict(''); }} aria-label="State"><option value="">All states</option>{states.map((item) => <option value={item} key={item}>{item}</option>)}</select>
          <select value={district} onChange={(event) => setDistrict(event.target.value)} disabled={!state} aria-label="District"><option value="">All districts</option>{districts.map((item) => <option value={item.name} key={item._id}>{item.name}</option>)}</select>
          <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Category"><option value="">All categories</option>{categories.map((item) => <option value={item} key={item}>{item}</option>)}</select>
          <label className="check"><input type="checkbox" checked={free} onChange={(event) => setFree(event.target.checked)} /> Free</label>
          <button type="submit">Apply</button>
        </form>
      </header>
      {loading ? <div className="event-neon-grid">{[0, 1, 2].map((item) => <div className="neon-skeleton" key={item} />)}</div> :
        events.length ? (
          <>
            <div className="event-neon-grid">{events.map((event) => (
              <article className="neon-event-card" key={event._id}>
                <Link className="event-image" to={`/events/${event._id}`}>
                  {event.sourceType === 'demo' && <span className="demo-badge">DEMO</span>}
                  <img src={event.images?.[0]} alt={`${event.title} in ${event.district || event.city}`} onError={(image) => { image.currentTarget.onerror = null; image.currentTarget.src = 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85'; }} />
                  <span className="event-category">{event.category}</span>
                </Link>
                <div className="event-card-content">
                  <p className="event-date"><CalendarDays size={14} /> {new Date(event.startDate).toLocaleDateString()}</p>
                  <h3><Link to={`/events/${event._id}`}>{event.title}</Link></h3>
                  <p className="event-location"><MapPin size={14} /> {event.district || event.city}, {event.state}</p>
                  <Link className="event-link" to={`/events/${event._id}`}>View event</Link>
                </div>
              </article>
            ))}</div>
            {meta.pages > 1 && <nav className="pagination" aria-label="Event pages">
              <button type="button" disabled={meta.page <= 1} onClick={() => changePage(meta.page - 1)}><ChevronLeft size={16} /> Previous</button>
              <span>Page {meta.page} of {meta.pages}</span>
              <button type="button" disabled={meta.page >= meta.pages} onClick={() => changePage(meta.page + 1)}>Next <ChevronRight size={16} /></button>
            </nav>}
          </>
        ) : <div className="neon-empty"><CalendarDays /><h3>No approved events found</h3><p>Try another state, district or category.</p></div>}
    </main>
  );
}
