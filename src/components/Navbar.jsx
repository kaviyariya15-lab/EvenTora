import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bell, Languages, Menu, Plus, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) { setUnread(0); return; }
    api.get('/notifications').then(({ data }) => setUnread(data.unreadCount || 0)).catch(() => setUnread(0));
  }, [user]);

  const switchLanguage = (event) => {
    const language = event.target.value;
    i18n.changeLanguage(language);
    localStorage.setItem('eventora-language', language);
  };

  const close = () => setOpen(false);
  const handleLogout = async () => {
    await logout();
    close();
  };

  return (
    <header className="navbar">
      <Link className="brand" to="/" onClick={close} aria-label="Eventora home">
        <span className="brand-mark"><Sparkles size={20} /></span>
        <span className="brand-name" aria-label="Eventora">
          {'EVENTORA'.split('').map((letter, index) => (
            <span key={index} style={{ '--letter': index }}>{letter}</span>
          ))}
        </span>
      </Link>
      <nav className={open ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
        <NavLink to="/" onClick={close}>{t('home')}</NavLink>
        <NavLink to="/explore" onClick={close}>{t('explore')}</NavLink>
        <NavLink to="/nearby" onClick={close}>{t('nearby')}</NavLink>
        <NavLink to="/map" onClick={close}>{t('map')}</NavLink>
        <NavLink to="/groups" onClick={close}>{t('joinWithMe')}</NavLink>
      </nav>
      <div className="nav-actions">
        <label className="language-control" title={t('language')}>
          <Languages size={17} />
          <select value={i18n.language} onChange={switchLanguage} aria-label={t('language')}>
            <option value="en">EN</option>
            <option value="ta">தமிழ்</option>
          </select>
        </label>
        <Link className="icon-button" to="/notifications" aria-label={`${t('notifications')}${unread > 0 ? `, ${unread} unread` : ''}`}>
          <Bell size={19} />{unread > 0 && <span className="notification-count">{unread > 99 ? '99+' : unread}</span>}
        </Link>
        {user ? (
          <>
              <Link className="nav-user" to={user.role === 'admin' ? '/admin' : user.role === 'organizer' ? '/organizer' : '/profile'}>{user.name?.split(' ')[0] || 'Account'}</Link>
              <button className="nav-logout" type="button" onClick={handleLogout}>{t('logout')}</button>
          </>
        ) : (
          <>
            <Link className="nav-login" to="/login">{t('login')}</Link>
            <Link className="nav-signup" to="/register">{t('signUp')}</Link>
          </>
        )}
        {(user?.role === 'organizer' || user?.role === 'admin') && <Link className="add-event-button" to="/events/new"><Plus size={16} /> {t('addEvent')}</Link>}
        <button className="menu-button" type="button" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
