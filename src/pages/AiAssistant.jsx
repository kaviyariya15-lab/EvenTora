import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, CalendarDays, MapPin, Send, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { formatEventDate } from '../utils/eventDate';

const suggestions = [
  'What events are happening today?',
  'Show free events near Chennai.',
  'Medical camps in Tamil Nadu.',
  'Upcoming workshops.',
  'Events in Coimbatore.'
];

export default function AiAssistant() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const ask = async (value) => {
    const prompt = value.trim();
    if (!prompt || loading) return;
    setQuestion(prompt);
    setLoading(true);
    setError('');
    setAnswer('');
    setEvents([]);
    try {
      const { data } = await api.post('/events/assistant', { question: prompt });
      setAnswer(data.answer);
      setEvents(data.events || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The assistant could not search events. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="demo-page assistant-page">
      <header className="demo-page-heading">
        <span className="section-kicker"><Sparkles size={14} /> EVENTORA EVENT GUIDE</span>
        <h1>Ask about real events</h1>
        <p>Answers and event cards come from Eventora’s approved MongoDB event records.</p>
      </header>
      <div className="assistant-panel">
        <div className="assistant-greeting"><span className="assistant-avatar"><Bot /></span><div><b>Eventora assistant</b><p>Ask about dates, places, categories, or free events.</p></div></div>
        <div className="assistant-suggestions">{suggestions.map((item) => <button key={item} type="button" disabled={loading} onClick={() => ask(item)}>{item}</button>)}</div>
        <form className="assistant-input" onSubmit={(event) => { event.preventDefault(); ask(question); }}>
          <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about events..." aria-label="Ask the event assistant" />
          <button type="submit" disabled={loading || !question.trim()} aria-label="Send question">{loading ? <span className="loading-spinner" /> : <Send size={18} />}</button>
        </form>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading && <p className="assistant-status" role="status">Searching approved events…</p>}
        {answer && <section className="assistant-answer"><h2><Bot size={19} /> Results for “{question}”</h2><p>{answer}</p>
          {events.length > 0 && <div className="assistant-results">{events.map((event) => <Link className="assistant-event" to={`/events/${event._id}`} key={event._id}>
            {event.images?.[0] && <img src={event.images[0]} alt="" />}
            <div><b>{event.title}</b><span><CalendarDays size={13} /> {formatEventDate(event.startDate)}</span><span><MapPin size={13} /> {[event.city, event.state].filter(Boolean).join(', ')}</span></div>
          </Link>)}</div>}
        </section>}
      </div>
    </main>
  );
}
