import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { divIcon } from 'leaflet';
import { Bookmark, CalendarDays, Clock, MapPin, Navigation, Share2, Flag, Users, ExternalLink, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const markerIcon = divIcon({ className: 'eventora-map-marker', html: '<span></span>', iconSize: [28,28], iconAnchor: [14,28] });

function haversineKm(a, b) {
  const toRad = (value) => value * Math.PI / 180;
  const earth = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const value = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * earth * Math.asin(Math.sqrt(value));
}

export default function EventDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('incorrect_location');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setLoading(true);
    api.get(`/events/${id}`).then(({ data }) => setEvent(data)).catch(() => setEvent(null)).finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!user) return;
    api.get('/users/saved-events').then(({ data }) => setSaved(data.some((item) => item._id === id))).catch(() => setSaved(false));
  }, [id, user]);

  const toggleSave = async () => {
    if (!user) { window.location.href = `/login?from=/events/${id}`; return; }
    try {
      if (saved) await api.delete(`/events/${id}/save`);
      else await api.post(`/events/${id}/save`);
      setSaved(!saved);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to update saved event.');
    }
  };

  const detectLocation = () => {
    if (!navigator.geolocation) { setLocationStatus('Location services are not supported.'); return; }
    setLocationStatus('Requesting location...');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUserLocation([coords.longitude, coords.latitude]);
        setLocationStatus('');
      },
      () => setLocationStatus('Location permission was denied.')
    );
  };

  const shareEvent = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: event.title, url: window.location.href }); } catch {}
    } else {
      await navigator.clipboard?.writeText(window.location.href);
      setMessage('Event link copied.');
    }
  };

  const submitReport = async (reportEvent) => {
    reportEvent.preventDefault();
    try {
      await api.post(`/events/${id}/report`, { reason: reportReason });
      setMessage('Report submitted for review.');
      setReportOpen(false);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to submit report.');
    }
  };

  if (loading) return <main className="details-page"><div className="neon-skeleton details-skeleton" /></main>;
  if (!event) return <main className="details-page"><div className="neon-empty"><h3>Event unavailable</h3><p>This event may be pending approval, cancelled or no longer active.</p><Link to="/explore">Browse events</Link></div></main>;

  const [longitude, latitude] = event.coordinates?.coordinates || [];
  const validCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude);
  const distance = validCoordinates && userLocation ? haversineKm(userLocation, [longitude, latitude]) : null;
  const directionsUrl = validCoordinates ? `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}` : '';
  const mainImage = event.images?.[0] || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=85';

  return (
    <main className="details-page">
      {message && <div className="details-message" role="status">{message}</div>}
      <header className="details-hero">
        <img src={mainImage} alt={event.title} onError={(image) => { image.currentTarget.onerror = null; image.currentTarget.src = 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=85'; }} />
        <div className="details-overlay" />
        {event.sourceType === 'demo' && <span className="demo-badge details-demo">DEMO EVENT</span>}
        <div className="details-title">
          <span className="event-category">{event.category}</span>
          <h1>{event.title}</h1>
          <p><MapPin size={16} /> {event.location || [event.district, event.city, event.state].filter(Boolean).join(', ')}</p>
        </div>
      </header>
      <div className="details-layout">
        <article className="details-main">
          <section className="details-section"><span className="section-kicker">ABOUT THIS EVENT</span><h2>Event overview</h2><p>{event.description}</p></section>
          <section className="details-section">
            <h2>Event information</h2>
            <div className="detail-facts">
              <div><CalendarDays /><span><b>Date</b>{new Date(event.startDate).toLocaleDateString()} to {new Date(event.endDate).toLocaleDateString()}</span></div>
              <div><Clock /><span><b>Time</b>{event.startTime || 'Not specified'} – {event.endTime || 'Not specified'}</span></div>
              <div><MapPin /><span><b>Venue</b>{event.location || 'Not specified'}</span></div>
              <div><Users /><span><b>Admission</b>{event.isFree ? 'Free' : `Paid${event.ticketPrice ? ` · ₹${event.ticketPrice}` : ''}`}</span></div>
            </div>
          </section>
          <section className="details-section"><h2>Address</h2><p>{event.address || [event.location, event.district, event.city, event.state, event.pincode].filter(Boolean).join(', ')}</p>{event.contactDetails?.phone && <p>Contact: {event.contactDetails.phone}</p>}{event.registrationUrl && <a className="registration-link" href={event.registrationUrl} target="_blank" rel="noreferrer">Registration <ExternalLink size={15} /></a>}</section>
          {validCoordinates && <section className="details-section">
            <div className="map-section-heading"><div><h2>Location</h2>{distance !== null && <p>{distance.toFixed(1)} km straight-line distance from your location</p>}</div><button type="button" onClick={detectLocation}>{<Navigation size={15} />} Use location</button></div>
            {locationStatus && <p className="location-status">{locationStatus}</p>}
            <div className="details-map"><MapContainer center={[latitude, longitude]} zoom={13} scrollWheelZoom={false}><TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /><Marker position={[latitude, longitude]} icon={markerIcon}><Popup>{event.title}</Popup></Marker>{userLocation && <Marker position={[userLocation[1], userLocation[0]]}><Popup>Your location</Popup></Marker>}</MapContainer></div>
            {directionsUrl && <a className="directions-button" href={directionsUrl} target="_blank" rel="noreferrer"><Navigation size={16} /> Get directions</a>}
          </section>}
        </article>
        <aside className="details-sidebar">
          <button className={saved ? 'detail-action active' : 'detail-action'} type="button" onClick={toggleSave}><Bookmark /> {saved ? 'Saved' : 'Save event'}</button>
          {user ? <Link className="detail-action" to={`/groups?event=${id}`}><Users /> Join With Me</Link> : <Link className="detail-action" to="/login"><Users /> Log in to join</Link>}
          <button className="detail-action" type="button" onClick={shareEvent}><Share2 /> Share event</button>
          <button className="detail-action" type="button" onClick={() => setReportOpen(!reportOpen)}><Flag /> Report event</button>
          {reportOpen && user && <form className="report-form" onSubmit={submitReport}><select value={reportReason} onChange={(event) => setReportReason(event.target.value)}><option value="fake">Fake event</option><option value="incorrect_location">Incorrect location</option><option value="cancelled">Cancelled event</option><option value="inappropriate">Inappropriate content</option></select><button type="submit">Submit report</button></form>}
          <div className="verification-card"><CheckCircle2 /><span><b>Event status</b>{event.verificationStatus === 'approved' ? 'Approved active event' : event.verificationStatus}</span></div>
          {event.sourceType === 'demo' && <p className="demo-disclaimer">This is clearly labelled demo data and is not a verified real-world announcement.</p>}
        </aside>
      </div>
    </main>
  );
}
