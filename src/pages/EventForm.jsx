import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';

const initialForm = {
  title: '', description: '', category: '', location: '', address: '', city: '', district: '', state: '',
  startDate: '', endDate: '', startTime: '', endTime: '', isFree: true, ticketPrice: 0,
  latitude: '13.0827', longitude: '80.2707', image: '', phone: ''
};

function indiaEventTime(date, time) {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - 330 * 60 * 1000).toISOString();
}

export default function EventForm() {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const update = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/events', {
        title: form.title,
        description: form.description,
        category: form.category,
        location: form.location,
        address: form.address,
        city: form.city,
        district: form.district,
        state: form.state,
        startDate: indiaEventTime(form.startDate, form.startTime || '09:00'),
        endDate: indiaEventTime(form.endDate, form.endTime || '17:00'),
        startTime: form.startTime,
        endTime: form.endTime,
        isFree: form.isFree,
        ticketPrice: form.isFree ? 0 : Number(form.ticketPrice),
        coordinates: [Number(form.longitude), Number(form.latitude)],
        images: form.image.trim() ? [form.image.trim()] : [],
        contactDetails: form.phone.trim() ? { phone: form.phone.trim() } : {}
      });
      setSuccess('Event submitted for admin review.');
      setForm(initialForm);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to submit your event.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="demo-page">
      <header className="demo-page-heading"><span className="section-kicker">ORGANIZER WORKSPACE</span><h1>Submit an event</h1><p>New events are reviewed before appearing in public discovery.</p></header>
      <form className="event-form" onSubmit={submit}>
        {error && <div className="form-error" role="alert">{error}</div>}
        {success && <div className="details-message" role="status">{success} <button type="button" className="text-action" onClick={() => navigate('/organizer')}>View dashboard</button></div>}
        <div className="event-form-grid">
          <label>Event title<input required maxLength="120" value={form.title} onChange={update('title')} /></label>
          <label>Category<input required list="event-categories" value={form.category} onChange={update('category')} /><datalist id="event-categories">{['Technology', 'Education', 'Health', 'Medical Camps', 'Blood Donation', 'Government Awareness', 'Job Fairs', 'Workshops', 'Hackathons', 'Sports', 'Music', 'Cultural Events', 'Festivals', 'Charity', 'Volunteering', 'Environment', 'Community Activities', 'Exhibitions', 'Yoga and Fitness'].map((item) => <option key={item} value={item} />)}</datalist></label>
          <label className="event-form-wide">Description<textarea required minLength="20" rows="4" value={form.description} onChange={update('description')} /></label>
          <label>Venue<input required value={form.location} onChange={update('location')} /></label>
          <label>Street / full address<input value={form.address} onChange={update('address')} /></label>
          <label>City<input required value={form.city} onChange={update('city')} /></label>
          <label>District<input value={form.district} onChange={update('district')} /></label>
          <label>State<input required value={form.state} onChange={update('state')} /></label>
          <label>Start date<input type="date" required value={form.startDate} onChange={update('startDate')} /></label>
          <label>End date<input type="date" required min={form.startDate} value={form.endDate} onChange={update('endDate')} /></label>
          <label>Start time<input type="time" value={form.startTime} onChange={update('startTime')} /></label>
          <label>End time<input type="time" value={form.endTime} onChange={update('endTime')} /></label>
          <label>Latitude<input type="number" step="any" required value={form.latitude} onChange={update('latitude')} /></label>
          <label>Longitude<input type="number" step="any" required value={form.longitude} onChange={update('longitude')} /></label>
          <label>Image URL<input type="url" value={form.image} onChange={update('image')} placeholder="https://…" /></label>
          <label>Contact phone<input type="tel" value={form.phone} onChange={update('phone')} /></label>
          <label className="event-form-check"><input type="checkbox" checked={form.isFree} onChange={update('isFree')} /> Free event</label>
          {!form.isFree && <label>Ticket price (₹)<input type="number" min="0" required value={form.ticketPrice} onChange={update('ticketPrice')} /></label>}
        </div>
        <button className="primary-action" type="submit" disabled={loading}>{loading ? 'Submitting…' : 'Submit for review'}</button>
      </form>
    </main>
  );
}
