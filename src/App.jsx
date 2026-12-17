import { Routes, Route } from 'react-router-dom';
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

function Page({ title }) {
  return <main className="simple-page"><h1>{title}</h1><p>This section is connected and ready for the next implementation phase.</p></main>;
}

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
        <Route path="/ai" element={<Page title="Event Guide AI" />} />
        <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/organizer" element={<ProtectedRoute roles={['organizer', 'admin']}><Page title="Organizer Dashboard" /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><Page title="Admin Dashboard" /></ProtectedRoute>} />
        <Route path="/events/new" element={<Page title="Add New Event" />} />
        <Route path="/category/:category" element={<Page title="Category Events" />} />
        <Route path="/events/:id" element={<EventDetails />} />
        <Route path="*" element={<Page title="Page not found" />} />
      </Routes>
      <AiButton />
      <footer className="footer">
        <div className="footer-brand"><strong>EVENTORA</strong><p>Every City. Every Experience.</p></div>
        <div><span>Discover</span><a href="/explore">Explore events</a><a href="/nearby">Nearby</a><a href="/map">Map</a></div>
        <div><span>Community</span><a href="/groups">Join With Me</a><a href="/ai">AI Assistant</a></div>
        <p className="copyright">© 2026 Eventora. Public discovery for every community.</p>
      </footer>
    </div>
  );
}
