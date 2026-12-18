import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, MapPin, Plus, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function Groups() {
  const [params, setParams] = useSearchParams();
  const eventId = params.get('event');
  const groupId = params.get('group');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [details, setDetails] = useState(null);
  const [membershipStatus, setMembershipStatus] = useState(null);
  const [requests, setRequests] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', participantLimit: 10, meetingInstructions: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      if (groupId) {
        const { data } = await api.get(`/groups/${groupId}`);
        setDetails(data);
        setGroups([]);
      } else {
        const { data } = eventId
          ? await api.get(`/groups/event/${eventId}`)
          : await api.get('/groups');
        setGroups(data);
        setDetails(null);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load groups.');
      setGroups([]);
      setDetails(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [eventId, groupId]);

  useEffect(() => {
    if (!user || !details?._id) { setMembershipStatus(null); return; }
    api.get(`/groups/${details._id}/membership`).then(({ data }) => setMembershipStatus(data.status))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load your membership status.'));
  }, [details, user]);

  useEffect(() => {
    const hostId = details?.host?._id || groups.find((group) => group.host?._id === user?.id)?._id;
    const hostUserId = details?.host?._id || groups.find((group) => group.host?._id === user?.id)?.host?._id;
    if (!user || !hostId || hostUserId !== user.id) { setRequests([]); return; }
    api.get(`/groups/${hostId}/members`).then(({ data }) => setRequests(data))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load group requests.'));
  }, [details, groups, user]);

  const createGroup = async (event) => {
    event.preventDefault();
    if (!user) { navigate('/login', { state: { from: { pathname: `/groups?event=${eventId}` } } }); return; }
    try {
      await api.post('/groups', { eventId, ...form });
      setCreateOpen(false);
      setMessage('Group created.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create group.');
    }
  };

  const join = async (id) => {
    if (!user) { navigate('/login', { state: { from: { pathname: `/groups?group=${id}` } } }); return; }
    setError('');
    try {
      await api.post(`/groups/${id}/join`);
      setMessage('Join request submitted. The host will notify you when it is reviewed.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to submit join request.');
    }
  };

  const leave = async (id) => {
    try {
      await api.delete(`/groups/${id}/leave`);
      setMessage('You left the group.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to leave group.');
    }
  };

  const respond = async (id, userId, status) => {
    try {
      await api.patch(`/groups/${id}/requests/${userId}`, { status });
      setMessage(`Request ${status}.`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update request.');
    }
  };

  const openGroup = (id) => setParams(eventId ? { event: eventId, group: id } : { group: id });
  const visibleGroups = groups.filter((group) => !eventId || String(group.event?._id || group.event) === eventId);
  const pendingRequests = requests.filter((member) => member.status === 'pending');

  return (
    <main className="groups-page">
      <header className="groups-header"><div><span className="section-kicker">JOIN WITH ME</span><h1>Find your event people</h1><p>Meet attendees and coordinate plans with opt-in groups.</p></div>{eventId && user && <button type="button" onClick={() => setCreateOpen(!createOpen)}><Plus /> Create group</button>}</header>
      {message && <div className="details-message" role="status">{message}</div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      {createOpen && <form className="create-group-form" onSubmit={createGroup}>
        <label>Group title<input required maxLength="80" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
        <label>Description<textarea maxLength="500" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <label>Meeting instructions<input maxLength="300" value={form.meetingInstructions} onChange={(event) => setForm({ ...form, meetingInstructions: event.target.value })} /></label>
        <label>Participant limit<input type="number" min="2" max="100" value={form.participantLimit} onChange={(event) => setForm({ ...form, participantLimit: Number(event.target.value) })} /></label>
        <button type="submit">Create group</button>
      </form>}
      {loading ? <div className="neon-skeleton" /> : details ? <section className="group-detail-panel">
        <button className="text-action" type="button" onClick={() => { setParams(eventId ? { event: eventId } : {}); }}><ArrowLeft size={16} /> Back to groups</button>
        <div className="group-host"><button type="button" className="avatar-button" onClick={() => setProfile(details.host)}>{details.host?.profileImage ? <img src={details.host.profileImage} alt="" /> : details.host?.name?.slice(0, 1)?.toUpperCase() || 'H'}</button><div><small>GROUP HOST</small><button type="button" className="profile-name-button" onClick={() => setProfile(details.host)}>{details.host?.name || 'Host'}</button></div></div>
        <h2>{details.title}</h2><p>{details.description || 'No group description provided.'}</p>
        {details.event && <Link className="group-event-link" to={`/events/${details.event._id}`}><CalendarDays size={16} /> {details.event.title} · {details.event.category} <span><MapPin size={14} /> {[details.event.city, details.event.state].filter(Boolean).join(', ')}</span></Link>}
        {details.meetingInstructions && <p className="meeting-instructions">{details.meetingInstructions}</p>}
        <div className="seat-count"><Users /><span><b>{details.participantCount}</b> participants</span><span><b>{details.remainingSeats}</b> seats left of {details.participantLimit}</span></div>
        {details.status === 'open' && details.remainingSeats > 0 && details.host?._id !== user?.id && !membershipStatus && <button className="primary-action" type="button" onClick={() => join(details._id)}>Request to join</button>}
        {membershipStatus === 'pending' && <p className="membership-status">Your request is waiting for host approval.</p>}
        {membershipStatus === 'accepted' && details.host?._id !== user?.id && <button className="secondary-action" type="button" onClick={() => leave(details._id)}>Leave group</button>}
        {membershipStatus === 'rejected' && <p className="membership-status">Your previous request was declined.</p>}
        <h3>Approved participants</h3><div className="participant-list">{details.members.map((member) => <button type="button" key={member._id} onClick={() => setProfile(member.user)}><span className="participant-avatar">{member.user?.profileImage ? <img src={member.user.profileImage} alt="" /> : member.user?.name?.slice(0, 1)?.toUpperCase() || '?'}</span><span>{member.user?.name || 'Participant'}<small>{[member.user?.city, member.user?.state].filter(Boolean).join(', ')}</small></span></button>)}</div>
        {details.host?._id === user?.id && <section className="host-requests"><h3>Pending requests ({pendingRequests.length})</h3>{pendingRequests.length ? pendingRequests.map((member) => <div key={member._id}><button type="button" className="profile-name-button" onClick={() => setProfile(member.user)}>{member.user?.name || 'User'}</button><button type="button" onClick={() => respond(details._id, member.user._id, 'accepted')}>Accept</button><button type="button" onClick={() => respond(details._id, member.user._id, 'rejected')}>Reject</button></div>) : <p>No pending requests.</p>}</section>}
      </section> : visibleGroups.length ? <div className="group-grid">{visibleGroups.map((group) => <article className="group-card" key={group._id}>
        <div className="group-host"><button type="button" className="avatar-button" onClick={() => setProfile(group.host)}>{group.host?.profileImage ? <img src={group.host.profileImage} alt="" /> : group.host?.name?.slice(0, 1)?.toUpperCase() || 'H'}</button><div><small>HOST</small><button type="button" className="profile-name-button" onClick={() => setProfile(group.host)}>{group.host?.name || 'Host'}</button></div></div>
        <h2>{group.title}</h2><p>{group.description || 'No group description provided.'}</p>
        {group.event && <Link className="group-event-link" to={`/events/${group.event._id}`}><CalendarDays size={15} /> {group.event.title}<span><MapPin size={13} /> {[group.event.city, group.event.state].filter(Boolean).join(', ')}</span></Link>}
        <div className="seat-count"><Users /><span><b>{group.participantCount}</b> participants</span><span><b>{group.remainingSeats}</b> seats left</span></div>
        <div className="group-actions"><button type="button" onClick={() => openGroup(group._id)}>View group</button><button type="button" disabled={group.remainingSeats === 0} onClick={() => join(group._id)}>{group.remainingSeats === 0 ? 'Full' : 'Join group'}</button></div>
      </article>)}</div> : <div className="neon-empty"><Users /><h3>{eventId ? 'No groups for this event yet' : 'No open groups right now'}</h3><p>{eventId ? 'Create a group to coordinate with other attendees.' : 'Open an event and choose Join With Me to start a group.'}</p><Link to={eventId ? `/events/${eventId}` : '/explore'}>{eventId ? 'View event' : 'Browse events'}</Link></div>}
      {profile && <div className="modal-backdrop" role="presentation" onClick={() => setProfile(null)}><section className="profile-modal" role="dialog" aria-modal="true" aria-label="Participant profile" onClick={(event) => event.stopPropagation()}><button type="button" className="modal-close" onClick={() => setProfile(null)} aria-label="Close profile"><X /></button><div className="participant-avatar large">{profile.profileImage ? <img src={profile.profileImage} alt="" /> : profile.name?.slice(0, 1)?.toUpperCase() || '?'}</div><h2>{profile.name || 'Participant'}</h2><p>{profile.privacy?.shareLocationWithGroup === false ? 'Location hidden by this member' : [profile.city, profile.state].filter(Boolean).join(', ') || 'Location not shared'}</p><small>Only profile details shared with this group are shown.</small></section></div>}
    </main>
  );
}
