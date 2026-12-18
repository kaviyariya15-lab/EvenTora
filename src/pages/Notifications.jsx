import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Settings } from 'lucide-react';
import { api } from '../services/api';

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unread, setUnread] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preferences, setPreferences] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    api.get('/notifications').then(({ data }) => { setItems(data.notifications); setUnread(data.unreadCount); })
      .catch((requestError) => { setError(requestError.response?.data?.message || 'Unable to load notifications.'); setItems([]); setUnread(0); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    api.get('/notifications/settings').then(({ data }) => setPreferences(data))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load notification preferences.'));
  }, []);

  const markAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      setItems((current) => current.map((item) => ({ ...item, read: true })));
      setUnread(0);
      setMessage('All notifications marked as read.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to mark notifications as read.');
    }
  };

  const markRead = async (item) => {
    if (item.read) return;
    try {
      await api.patch(`/notifications/${item._id}/read`);
      setItems((current) => current.map((notification) => notification._id === item._id ? { ...notification, read: true } : notification));
      setUnread((count) => Math.max(0, count - 1));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to mark this notification as read.');
    }
  };

  const savePreferences = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.put('/notifications/settings', preferences);
      setPreferences(data);
      setMessage('Notification preferences saved.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save notification preferences.');
    }
  };

  const enableBrowserPush = async () => {
    if (!('Notification' in window)) {
      setError('Browser notifications are not supported in this browser.');
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setError('Browser notification permission was not granted.');
        return;
      }
      const next = { ...preferences, browserPushEnabled: true };
      const { data } = await api.put('/notifications/settings', next);
      setPreferences(data);
      setMessage('Browser notifications enabled.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to enable browser notifications.');
    }
  };

  return (
    <main className="notifications-page">
      <header className="notification-header"><div><span className="section-kicker">ACTIVITY</span><h1>Notifications</h1><p>{unread} unread</p></div><div><button type="button" onClick={() => setSettingsOpen(!settingsOpen)}><Settings size={16} /> Preferences</button><button type="button" disabled={!unread} onClick={markAll}><CheckCheck size={16} /> Mark all read</button></div></header>
      {error && <div className="form-error" role="alert">{error}</div>}
      {message && <div className="details-message" role="status">{message}</div>}
      {settingsOpen && preferences && <form className="notification-settings" onSubmit={savePreferences}>
        <label className="toggle-row"><span>Enable notifications</span><input type="checkbox" checked={preferences.enabled} onChange={(event) => setPreferences({ ...preferences, enabled: event.target.checked })} /></label>
        <label>Radius (km)<input type="number" min="1" max="500" value={preferences.radiusKm} onChange={(event) => setPreferences({ ...preferences, radiusKm: Number(event.target.value) })} /></label>
        <label>Reminder timing<select value={preferences.reminderHours} onChange={(event) => setPreferences({ ...preferences, reminderHours: Number(event.target.value) })}><option value="1">1 hour</option><option value="6">6 hours</option><option value="24">24 hours</option><option value="48">48 hours</option><option value="72">72 hours</option></select></label>
        <button type="button" onClick={enableBrowserPush}>Enable browser notifications</button>
        <button type="submit">Save preferences</button>
      </form>}
      {loading ? <div className="neon-skeleton notification-skeleton" /> : items.length ? <div className="notification-list">{items.map((item) => <Link className={item.read ? 'notification-row read' : 'notification-row'} to={item.link || '/notifications'} key={item._id} onClick={() => markRead(item)}><span className="notification-bell"><Bell /></span><div><h3>{item.title}</h3><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small></div>{!item.read && <b />}</Link>)}</div> : <div className="neon-empty"><Bell /><h3>No notifications</h3><p>You will receive notifications when actual event or group activity occurs.</p></div>}
    </main>
  );
}
