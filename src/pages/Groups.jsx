import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function Groups() {
  const [params] = useSearchParams();
  const eventId = params.get('event');
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [requests, setRequests] = useState({});
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', participantLimit: 10, meetingInstructions: '' });
  const [message, setMessage] = useState('');
  const [members, setMembers] = useState([]);

  const load = () => {
    if (!eventId) return;
    api.get(`/groups/event/${eventId}`).then(({ data }) => setGroups(data)).catch(() => setGroups([]));
  };

  useEffect(() => { load(); }, [eventId]);
  useEffect(() => {
    if (!user || !groups.length) return;
    const hostedGroup = groups.find((group) => group.host?._id === user.id);
    if (!hostedGroup) { setMembers([]); return; }
    api.get(`/groups/${hostedGroup._id}/members`).then(({ data }) => setMembers(data)).catch(() => setMembers([]));
  }, [groups, user]);

  const createGroup = async (event) => {
    event.preventDefault();
    if (!user) { window.location.href = '/login'; return; }
    try {
      await api.post('/groups', { eventId, ...form });
      setCreateOpen(false);
      setMessage('Group created.');
      load();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to create group.');
    }
  };

  const join = async (groupId) => {
    if (!user) { window.location.href = '/login'; return; }
    try {
      await api.post(`/groups/${groupId}/join`);
      setMessage('Join request submitted.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to submit join request.');
    }
  };

  const leave = async (groupId) => {
    try {
      await api.delete(`/groups/${groupId}/leave`);
      setMessage('You left the group.');
      load();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to leave group.');
    }
  };

  const respond = async (groupId, userId, status) => {
    try {
      await api.patch(`/groups/${groupId}/requests/${userId}`, { status });
      setMessage(`Request ${status}.`);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to update request.');
    }
  };

  return (
    <main className="groups-page">
      <header className="groups-header"><div><span className="section-kicker">JOIN WITH ME</span><h1>Event community groups</h1></div>{eventId && user && <button type="button" onClick={() => setCreateOpen(!createOpen)}><Plus /> Create group</button>}</header>
      {message && <div className="details-message">{message}</div>}
      {createOpen && <form className="create-group-form" onSubmit={createGroup}>
        <label>Group title<input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
        <label>Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <label>Meeting instructions<input value={form.meetingInstructions} onChange={(event) => setForm({ ...form, meetingInstructions: event.target.value })} /></label>
        <label>Participant limit<input type="number" min="2" max="100" value={form.participantLimit} onChange={(event) => setForm({ ...form, participantLimit: Number(event.target.value) })} /></label>
        <button type="submit">Create group</button>
      </form>}
      {!eventId ? <div className="neon-empty"><Users /><h3>Select an event</h3><p>Open an event and choose Join With Me to see its groups.</p></div> : groups.length ? <div className="group-grid">{groups.map((group) => <article className="group-card" key={group._id}>
        <div className="group-host"><span>{group.host?.name?.charAt(0)?.toUpperCase() || 'H'}</span><div><small>HOST</small><strong>{group.host?.name || 'Host'}</strong></div></div>
        <h2>{group.title}</h2><p>{group.description || 'No group description provided.'}</p>
        {group.meetingInstructions && <p className="meeting-instructions">{group.meetingInstructions}</p>}
        <div className="seat-count"><Users /><span><b>{group.participantCount}</b> participants</span><span><b>{group.remainingSeats}</b> seats left</span></div>
        {group.status === 'open' && user && <div className="group-actions"><button type="button" onClick={() => join(group._id)}>Request to join</button><button type="button" onClick={() => leave(group._id)}>Leave</button></div>}
        {group.announcements?.length > 0 && <div className="group-announcements"><b>Announcements</b>{group.announcements.slice(-3).map((item, index) => <p key={index}>{item.text}</p>)}</div>}
        {group.host?._id === user?.id && <div className="host-requests"><b>Pending requests</b>{members.filter((member) => member.status === 'pending').map((member) => <div key={member._id}><span>{member.user?.name || 'User'}</span><button type="button" onClick={() => respond(group._id, member.user._id, 'accepted')}>Accept</button><button type="button" onClick={() => respond(group._id, member.user._id, 'rejected')}>Reject</button></div>)}{members.filter((member) => member.status === 'pending').length === 0 && <p>No pending requests.</p>}</div>}
      </article>)}</div> : <div className="neon-empty"><Users /><h3>No groups yet</h3><p>Create the first Join With Me group for this event.</p></div>}
    </main>
  );
}
