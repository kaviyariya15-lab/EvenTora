import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { divIcon } from 'leaflet';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';

const markerIcon = divIcon({
  className: 'eventora-map-marker',
  html: '<span></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -26]
});

export default function MapPage() {
  const [params] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/events', { params: {
      limit: 1000,
      state: params.get('state') || undefined,
      district: params.get('district') || undefined,
      category: params.get('category') || undefined
    } })
      .then(({ data }) => setEvents((data.events || []).filter((event) => event.coordinates?.coordinates?.length === 2)))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, [params]);

  const center = useMemo(() => {
    if (!events.length) return [20.5937, 78.9629];
    const [longitude, latitude] = events[0].coordinates.coordinates;
    return [latitude, longitude];
  }, [events]);

  return (
    <main className="map-page">
      <header className="map-heading"><div><span className="section-kicker">EVENTS ACROSS INDIA</span><h1>Interactive map</h1></div><span>{loading ? 'Loading...' : `${events.length} approved events`}</span></header>
      <div className="map-shell">
        <MapContainer center={center} zoom={events.length ? 5 : 4} scrollWheelZoom className="event-map">
          <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {events.map((event) => {
            const [longitude, latitude] = event.coordinates.coordinates;
            return (
              <Marker position={[latitude, longitude]} icon={markerIcon} key={event._id}>
                <Popup>
                  <div className="map-popup">
                    {event.sourceType === 'demo' && <b className="popup-demo">DEMO</b>}
                    {event.images?.[0] && <img src={event.images[0]} alt="" onError={(image) => { image.currentTarget.style.display = 'none'; }} />}
                    <strong>{event.title}</strong><span>{event.category}</span><span>{event.district || event.city}, {event.state}</span><Link to={`/events/${event._id}`}>View event</Link>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </main>
  );
}
