import { Routes, Route, Link } from 'react-router-dom';
import Navbar from './components/Navbar';
import AiButton from './components/AiButton';
import Home from './pages/Home';
import Explore from './pages/Explore';
import Login from './pages/Login';
import Register from './pages/Register';
import { useAuth } from './context/AuthContext';
import { Navigate } from 'react-router-dom';
import Nearby from './pages/Nearby';
import MapPage from './pages/MapPage';
import Profile from './pages/Profile';
import EventDetails from './pages/EventDetails';
import Groups from './pages/Groups';
import Notifications from './pages/Notifications';
import AiAssistant from './pages/AiAssistant';
import OrganizerDashboard from './pages/OrganizerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import EventForm from './pages/EventForm';
import SavedEvents from './pages/SavedEvents';
import InfoPages from './pages/InfoPages';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="simple-page"><p>Loading account...</p></main>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/nearby" element={<Nearby />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/groups" element={<Groups />} />
        <Route path="/ai" element={<AiAssistant />} />
        <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/organizer" element={<ProtectedRoute roles={['organizer', 'admin']}><OrganizerDashboard /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/events/new" element={<ProtectedRoute roles={['organizer', 'admin']}><EventForm /></ProtectedRoute>} />
        <Route path="/category/:category" element={<Explore />} />
        <Route path="/saved" element={<ProtectedRoute><SavedEvents /></ProtectedRoute>} />
        <Route path="/about" element={<InfoPages />} />
        <Route path="/contact" element={<InfoPages />} />
        <Route path="/settings" element={<InfoPages />} />
        <Route path="/events/:id" element={<EventDetails />} />
        <Route path="*" element={<main className="simple-page"><h1>Page not found</h1><p>This Eventora page does not exist.</p><Link to="/">Return home</Link></main>} />
      </Routes>
      <AiButton />
      <footer className="footer">
        <div className="footer-brand"><strong>EVENTORA</strong><p>Every City. Every Experience.</p></div>
        <div><span>Discover</span><Link to="/explore">Explore events</Link><Link to="/nearby">Nearby</Link><Link to="/map">Map</Link><Link to="/saved">Saved events</Link></div>
        <div><span>Community</span><Link to="/groups">Join With Me</Link><Link to="/ai">AI Assistant</Link><Link to="/about">About</Link><Link to="/contact">Contact</Link><Link to="/settings">Settings</Link></div>
        <p className="copyright">© 2026 Eventora. Public discovery for every community.</p>
      </footer>
    </div>
  );
}
