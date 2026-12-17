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

  const load = () => {
    setLoading(true);
    api.get('/notifications').then(({ data }) => { setItems(data.notifications); setUnread(data.unreadCount); }).catch(() => { setItems([]); setUnread(0); }).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    api.get('/notifications/settings').then(({ data }) => setPreferences(data)).catch(() => setPreferences(null));
  }, []);

  const markAll = async () => {
    await api.patch('/notifications/read-all');
    load();
  };

  const markRead = async (item) => {
    if (!item.read) await api.patch(`/notifications/${item._id}/read`);
  };

  const savePreferences = async (event) => {
    event.preventDefault();
    await api.put('/notifications/settings', preferences);
  };

  const enableBrowserPush = async () => {
    if (!('Notification' in window)) return;
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const next = { ...preferences, browserPushEnabled: true };
      setPreferences(next);
      await api.put('/notifications/settings', next);
    }
  };

  return (
    <main className="notifications-page">
      <header className="notification-header"><div><span className="section-kicker">ACTIVITY</span><h1>Notifications</h1></div><div><button type="button" onClick={() => setSettingsOpen(!settingsOpen)}><Settings size={16} /> Preferences</button><button type="button" onClick={markAll}><CheckCheck size={16} /> Mark all read</button></div></header>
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
