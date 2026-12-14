import { useCallback, useState } from "react";
import { api } from "./api.js";
import { usePolling } from "./usePolling.js";
import ChatWindow from "./ChatWindow.jsx";
import Profile from "./Profile.jsx";

function Avatar({ user }) {
  return user.avatarUrl ? (
    <img className="avatar" src={user.avatarUrl} alt="" />
  ) : (
    <span className="avatar">{user.displayName[0].toUpperCase()}</span>
  );
}

export default function Chat({ onLogout }) {
  const [data, setData] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [picked, setPicked] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const [me, users, conversations] = await Promise.all([
      api("/me"),
      api("/users"),
      api("/conversations"),
    ]);
    setData({ me, users, conversations });
  }, []);
  usePolling(refresh, 5000);

  if (!data) return <p className="card">Loading...</p>;
  const { me, users, conversations } = data;

  function titleOf(conversation) {
    if (conversation.isGroup) return `# ${conversation.name}`;
    return conversation.members.find((m) => m.id !== me.id).displayName;
  }

  async function startConversation(body) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const conversation = await api("/conversations", { method: "POST", body });
      await refresh();
      setActiveId(conversation.id);
      setShowProfile(false);
      setPicked([]);
      setGroupName("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function togglePicked(id) {
    setPicked(picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id]);
  }

  const active = conversations.find((c) => c.id === activeId);

  return (
    <div className="layout">
      <aside>
        <p>
          <Avatar user={me} /> <strong>{me.displayName}</strong>
        </p>
        <button onClick={() => setShowProfile(true)}>Edit profile</button>
        <button onClick={onLogout}>Log out</button>

        <h3>Chats</h3>
        {conversations.map((c) => (
          <button
            key={c.id}
            className="row"
            onClick={() => {
              setActiveId(c.id);
              setShowProfile(false);
            }}
          >
            {titleOf(c)}
          </button>
        ))}

        <h3>People</h3>
        {users.map((user) => (
          <div key={user.id} className="person" title={user.bio}>
            <input
              type="checkbox"
              aria-label={`Add ${user.displayName} to group`}
              checked={picked.includes(user.id)}
              onChange={() => togglePicked(user.id)}
            />
            <Avatar user={user} />
            <button
              className="link"
              onClick={() => startConversation({ userIds: [user.id] })}
            >
              {user.displayName}
            </button>
            <span className={user.online ? "dot on" : "dot"} title={user.online ? "Online" : "Offline"} />
          </div>
        ))}

        <h3>New group</h3>
        <input
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          placeholder="Group name"
          maxLength={30}
        />
        <button disabled={busy}
          onClick={() => startConversation({ isGroup: true, name: groupName, userIds: picked })}
        >
          Create group
        </button>
        {error && <p className="error">{error}</p>}
      </aside>

      <main>
        {showProfile ? (
          <Profile onClose={() => setShowProfile(false)} />
        ) : active ? (
          <ChatWindow key={active.id} conversationId={active.id} title={titleOf(active)} myId={me.id} />
        ) : (
          <p className="card">Click a person to start chatting.</p>
        )}
      </main>
    </div>
  );
}