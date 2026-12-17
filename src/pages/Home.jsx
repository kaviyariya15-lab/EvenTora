import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BellRing, Bot, CalendarDays, GraduationCap, HeartHandshake,
  MapPin, Search, Sparkles, Stethoscope, Users, Leaf, Cpu, Map,
  TicketCheck, Trophy
} from 'lucide-react';
import { api } from '../services/api';

const categories = [
  { name: 'Medical Camps', key: 'health', icon: Stethoscope, image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=85' },
  { name: 'Education', key: 'education', icon: GraduationCap, image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=600&q=85' },
  { name: 'Sports', key: 'sports', icon: Trophy, image: 'https://images.unsplash.com/photo-1530137073520-4ea6a11f6f4e?auto=format&fit=crop&w=600&q=85' },
  { name: 'Community', key: 'community', icon: Users, image: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=600&q=85' },
  { name: 'Technology', key: 'technology', icon: Cpu, image: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=600&q=85' },
  { name: 'Environment', key: 'environment', icon: Leaf, image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=600&q=85' }
];

const eventImages = [
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=900&q=85'
];

function EventCard({ event, index = 0 }) {
  const date = event?.startDate ? new Date(event.startDate) : null;
  const image = event?.images?.[0] || eventImages[index % eventImages.length];
  return (
    <article className="neon-event-card reveal-card">
      <Link className="event-image" to={`/events/${event._id}`}>
        <img src={image} alt={event.title} />
        <span className="event-category">{event.category}</span>
        {event.isFree && <span className="event-free">Free</span>}
      </Link>
      <div className="event-card-content">
        <p className="event-date">
          <CalendarDays size={14} />
          {date ? date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Date to be confirmed'}
        </p>
        <h3><Link to={`/events/${event._id}`}>{event.title}</Link></h3>
        <p className="event-location"><MapPin size={14} /> {event.city}, {event.state}</p>
        <Link className="event-link" to={`/events/${event._id}`}>View event <ArrowRight size={14} /></Link>
      </div>
    </article>
  );
}

export default function Home() {
  const [events, setEvents] = useState([]);
  const [nearby, setNearby] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [city, setCity] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    api.get('/events/upcoming')
      .then(({ data }) => setEvents(Array.isArray(data) ? data : []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      alert('Location services are not supported by this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const { data } = await api.get('/events/nearby', { params: { lat: coords.latitude, lng: coords.longitude, distance: 25 } });
          setNearby(Array.isArray(data) ? data : []);
        } catch {
          setNearby([]);
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        alert('Location permission was denied. Select a city to search instead.');
      }
    );
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('search', query.trim());
    if (city.trim()) params.set('city', city.trim());
    window.location.href = `/explore${params.toString() ? `?${params}` : ''}`;
  };

  return (
    <main className="midnight-home">
      <section className="midnight-hero">
        <div className="hero-grid-glow" />
        <span className="particle particle-a" /><span className="particle particle-b" />
        <span className="particle particle-c" /><span className="particle particle-d" />
        <div className="hero-copy">
          <div className="hero-eyebrow"><Sparkles size={15} /> INDIA'S ACTIVITY DISCOVERY PLATFORM</div>
          <h1>Find what moves<br /><span>your city.</span></h1>
          <p>Every city. Every experience. Discover events, camps, workshops and community moments happening around you.</p>
          <form className="midnight-search" onSubmit={submitSearch}>
            <label><Search size={20} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search events, workshops, camps..." /></label>
            <label><MapPin size={18} /><input value={city} onChange={(event) => setCity(event.target.value)} placeholder="City or state" /></label>
            <button type="submit">Explore <ArrowRight size={17} /></button>
          </form>
          <button className="nearby-location" type="button" onClick={detectLocation} disabled={locating}>
            <MapPin size={16} /> {locating ? 'Finding nearby events...' : 'Use my location'}
          </button>
        </div>

        <div className="hero-visual" aria-label="Event discovery preview">
          <div className="visual-rings"><div /><div /><div /></div>
          <div className="hero-photo photo-main">
            <img src="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=90" alt="Live cultural event" />
          </div>
          <div className="floating-stat stat-one"><TicketCheck /><span><strong>1.2K+</strong>Live events</span></div>
          <div className="floating-stat stat-two"><Users /><span><strong>Community</strong>Join together</span></div>
        </div>
      </section>

      <section className="midnight-section category-section">
        <div className="section-title-row">
          <div><span className="section-kicker">EXPLORE</span><h2>Discover by category</h2></div>
          <Link to="/explore">View all <ArrowRight size={15} /></Link>
        </div>
        <div className="category-neon-grid">
          {categories.map(({ name, key, icon: Icon, image }) => (
            <Link className="category-neon-card reveal-card" to={`/category/${key}`} key={key}>
              <img src={image} alt="" />
              <div className="category-overlay" />
              <span className="category-neon-icon"><Icon /></span>
              <strong>{name}</strong>
              <ArrowRight size={15} />
            </Link>
          ))}
        </div>
      </section>

      {nearby.length > 0 && (
        <section className="midnight-section">
          <div className="section-title-row"><div><span className="section-kicker">AROUND YOU</span><h2>Nearby events</h2></div><Link to="/nearby">Open map <Map size={15} /></Link></div>
          <div className="event-neon-grid">{nearby.slice(0, 3).map((event, index) => <EventCard event={event} index={index} key={event._id} />)}</div>
        </section>
      )}

      <section className="midnight-section">
        <div className="section-title-row">
          <div><span className="section-kicker">TRENDING NOW</span><h2>Featured experiences</h2></div>
          <Link to="/explore">Explore all <ArrowRight size={15} /></Link>
        </div>
        {loading ? (
          <div className="event-neon-grid">{[0, 1, 2].map((item) => <div className="neon-skeleton" key={item} />)}</div>
        ) : events.length ? (
          <div className="event-neon-grid">{events.slice(0, 6).map((event, index) => <EventCard event={event} index={index} key={event._id} />)}</div>
        ) : (
          <div className="neon-empty">
            <CalendarDays />
            <h3>No approved events available yet</h3>
            <p>Verified events will appear here once organizers submit and admins approve them.</p>
            <Link to="/explore">Browse activities</Link>
          </div>
        )}
      </section>

      <section className="midnight-section feature-grid-section">
        <div className="feature-neon-grid">
          <Link className="feature-neon-card reveal-card" to="/groups">
            <span className="feature-icon purple"><Users /></span>
            <div><span>COMMUNITY</span><h3>Join With Me</h3><p>Meet people attending the same event and create shared plans.</p></div>
            <ArrowRight />
          </Link>
          <Link className="feature-neon-card reveal-card" to="/ai">
            <span className="feature-icon blue"><Bot /></span>
            <div><span>EVENT GUIDE AI</span><h3>Your activity assistant</h3><p>Search naturally in English or Tamil and find real approved events.</p></div>
            <ArrowRight />
          </Link>
          <Link className="feature-neon-card reveal-card" to="/notifications">
            <span className="feature-icon pink"><BellRing /></span>
            <div><span>SMART ALERTS</span><h3>Never miss a moment</h3><p>Follow interests and get timely reminders about events you love.</p></div>
            <ArrowRight />
          </Link>
        </div>
      </section>
    </main>
  );
}
