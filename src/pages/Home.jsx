import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, BellRing, Bot, CalendarDays, GraduationCap, HeartHandshake,
  MapPin, Search, Sparkles, Stethoscope, Users, Leaf, Cpu, Map,
  TicketCheck, Trophy, Code2, BriefcaseBusiness, Music2, Palette, PartyPopper,
  Heart, Landmark
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatEventDate } from '../utils/eventDate';

const categories = [
  { name: 'Technology', key: 'technology', icon: Cpu, image: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=600&q=85' },
  { name: 'Education', key: 'education', icon: GraduationCap, image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=600&q=85' },
  { name: 'Health', key: 'health', icon: Stethoscope, image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=85' },
  { name: 'Medical Camps', key: 'medical-camps', icon: Stethoscope, image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=85' },
  { name: 'Blood Donation', key: 'blood-donation', icon: HeartHandshake, image: 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=600&q=85' },
  { name: 'Government Awareness', key: 'government-awareness', icon: Landmark, image: 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=600&q=85' },
  { name: 'Job Fairs', key: 'job-fairs', icon: BriefcaseBusiness, image: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=600&q=85' },
  { name: 'Workshops', key: 'workshops', icon: GraduationCap, image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=600&q=85' },
  { name: 'Hackathons', key: 'hackathons', icon: Code2, image: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=600&q=85' },
  { name: 'Sports', key: 'sports', icon: Trophy, image: 'https://images.unsplash.com/photo-1530137073520-4ea6a11f6f4e?auto=format&fit=crop&w=600&q=85' },
  { name: 'Music', key: 'music', icon: Music2, image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=600&q=85' },
  { name: 'Cultural Events', key: 'cultural-events', icon: Palette, image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=600&q=85' },
  { name: 'Festivals', key: 'festivals', icon: PartyPopper, image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=600&q=85' },
  { name: 'Charity', key: 'charity', icon: HeartHandshake, image: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=600&q=85' },
  { name: 'Volunteering', key: 'volunteering', icon: Users, image: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=600&q=85' },
  { name: 'Environment', key: 'environment', icon: Leaf, image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=600&q=85' },
  { name: 'Community Activities', key: 'community-activities', icon: Users, image: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=600&q=85' },
  { name: 'Exhibitions', key: 'exhibitions', icon: Palette, image: 'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=600&q=85' },
  { name: 'Yoga and Fitness', key: 'yoga-and-fitness', icon: Heart, image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&q=85' }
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
          {date ? formatEventDate(date) : 'Date to be confirmed'}
        </p>
        <h3><Link to={`/events/${event._id}`}>{event.title}</Link></h3>
        <p className="event-location"><MapPin size={14} /> {event.city}, {event.state}</p>
        <Link className="event-link" to={`/events/${event._id}`}>View event <ArrowRight size={14} /></Link>
      </div>
    </article>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recent, setRecent] = useState([]);
  const [community, setCommunity] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [nearby, setNearby] = useState([]);
  const [nearbyMessage, setNearbyMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState('');
  const [locating, setLocating] = useState(false);
  const [city, setCity] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    api.get('/events/upcoming')
      .then(({ data }) => setEvents(Array.isArray(data) ? data : []))
      .catch(() => { setEvents([]); setFeedError('Unable to load events right now.'); })
      .finally(() => setLoading(false));
    api.get('/events/trending').then(({ data }) => setTrending(data)).catch(() => setTrending([]));
    api.get('/events/recent').then(({ data }) => setRecent(data)).catch(() => setRecent([]));
    api.get('/events/community').then(({ data }) => setCommunity(data)).catch(() => setCommunity([]));
    if (user) api.get('/events/recommended').then(({ data }) => setRecommended(data)).catch(() => setRecommended([]));
  }, [user]);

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
          setNearbyMessage(Array.isArray(data) && data.length ? `${data.length} approved events within 25 km.` : 'No approved events found within 25 km.');
        } catch {
          setNearby([]);
          setNearbyMessage('Unable to load nearby events. Try the map or search by city.');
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
    navigate(`/explore${params.toString() ? `?${params}` : ''}`);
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
          <div className="floating-stat stat-one"><TicketCheck /><span><strong>Discover</strong>Live events</span></div>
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

      {(nearby.length > 0 || nearbyMessage) && (
        <section className="midnight-section">
          <div className="section-title-row"><div><span className="section-kicker">AROUND YOU</span><h2>Nearby events</h2><p>{nearbyMessage}</p></div><Link to="/nearby">Open map <Map size={15} /></Link></div>
          {nearby.length > 0 && <div className="event-neon-grid">{nearby.slice(0, 3).map((event, index) => <EventCard event={event} index={index} key={event._id} />)}</div>}
        </section>
      )}

      <section className="midnight-section">
        <div className="section-title-row">
        <div><span className="section-kicker">FEATURED</span><h2>Events to explore</h2></div>
          <Link to="/explore">Explore all <ArrowRight size={15} /></Link>
        </div>
        {feedError && <p className="form-error" role="alert">{feedError}</p>}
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

      {trending.length > 0 && <section className="midnight-section">
        <div className="section-title-row"><div><span className="section-kicker">COMMUNITY FAVOURITES</span><h2>Trending events</h2></div><Link to="/explore">Explore all <ArrowRight size={15} /></Link></div>
        <div className="event-neon-grid">{trending.slice(0, 3).map((event, index) => <EventCard event={event} index={index} key={event._id} />)}</div>
      </section>}

      {recent.length > 0 && <section className="midnight-section">
        <div className="section-title-row"><div><span className="section-kicker">NEW IN EVENTORA</span><h2>Recently added</h2></div><Link to="/explore">Browse all <ArrowRight size={15} /></Link></div>
        <div className="event-neon-grid">{recent.slice(0, 3).map((event, index) => <EventCard event={event} index={index} key={event._id} />)}</div>
      </section>}

      {user && recommended.length > 0 && <section className="midnight-section">
        <div className="section-title-row"><div><span className="section-kicker">FOR YOUR INTERESTS</span><h2>Recommended events</h2></div><Link to="/profile">Update interests <ArrowRight size={15} /></Link></div>
        <div className="event-neon-grid">{recommended.slice(0, 3).map((event, index) => <EventCard event={event} index={index} key={event._id} />)}</div>
      </section>}

      {community.length > 0 && <section className="midnight-section">
        <div className="section-title-row"><div><span className="section-kicker">MAKE A DIFFERENCE</span><h2>Community activities</h2></div><Link to="/category/community-activities">View community events <ArrowRight size={15} /></Link></div>
        <div className="event-neon-grid">{community.slice(0, 3).map((event, index) => <EventCard event={event} index={index} key={event._id} />)}</div>
      </section>}

      {!loading && events.length > 0 && <section className="midnight-section">
        <div className="section-title-row"><div><span className="section-kicker">COMING UP</span><h2>Upcoming events</h2></div><Link to="/explore">See all <ArrowRight size={15} /></Link></div>
        <div className="event-neon-grid">{events.slice(0, 3).map((event, index) => <EventCard event={event} index={index + 2} key={event._id} />)}</div>
      </section>}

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
