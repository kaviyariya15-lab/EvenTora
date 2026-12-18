import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Navigation } from 'lucide-react';
import { api } from '../services/api';
import { formatEventDate } from '../utils/eventDate';

export default function Nearby() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  const findNearby = () => {
    if (!navigator.geolocation) {
      setStatus('Location services are not supported. Showing approved events in the region.');
      return;
    }
    setLoading(true);
    setStatus('Getting your location...');
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const { data } = await api.get('/events/nearby', {
            params: { lat: coords.latitude, lng: coords.longitude, distance: 25 }
          });
          setEvents(Array.isArray(data) ? data : []);
          setStatus(`${Array.isArray(data) ? data.length : 0} approved events within 25 km`);
        } catch {
          setEvents([]);
          setStatus('Unable to load nearby events.');
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setStatus('Location permission was denied. Showing approved events you can filter manually.');
        api.get('/events').then(({ data }) => setEvents(data.events || [])).catch(() => setEvents([]));
      }
    );
  };

  useEffect(() => {
    api.get('/events').then(({ data }) => setEvents(data.events || [])).catch(() => setEvents([]));
  }, []);

  return (
    <main className="discover-page nearby-page">
      <header className="discover-header nearby-heading">
        <div><span className="section-kicker">LOCATION</span><h1>Nearby events</h1><p>{status || 'Use your location to find approved events around you.'}</p></div>
        <button className="nearby-action" type="button" onClick={findNearby} disabled={loading}><Navigation size={17} /> {loading ? 'Locating...' : 'Use my location'}</button>
      </header>
      {events.length ? (
        <div className="event-neon-grid">
          {events.map((event) => (
            <article className="neon-event-card" key={event._id}>
              <div className="event-card-content">
                <p className="event-date"><CalendarDays size={14} /> {formatEventDate(event.startDate)}</p>
                <h3><Link to={`/events/${event._id}`}>{event.title}</Link></h3>
                <p className="event-location"><MapPin size={14} /> {event.city}, {event.state}</p>
                <Link className="event-link" to={`/events/${event._id}`}>View event</Link>
              </div>
            </article>
          ))}
        </div>
      ) : <div className="neon-empty"><MapPin /><h3>No nearby events found</h3><p>Location discovery will show approved events once your browser location is available.</p></div>}
    </main>
  );
}
