import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { usePolling } from "./usePolling.js";

// Join two message lists without duplicates, oldest first
function merge(oldList, newList) {
  const byId = new Map([...oldList, ...newList].map((m) => [m.id, m]));
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the file"));
    reader.readAsDataURL(file);
  });
}

export default function ChatWindow({ conversationId, title, myId }) {
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const lastId = useRef(0);
  const bottom = useRef(null);

  const loadNew = useCallback(
    async (isStopped) => {
      const query = lastId.current ? `?after=${lastId.current}` : "";
      const fresh = await api(`/conversations/${conversationId}/messages${query}`);
      if (isStopped() || fresh.length === 0) return;
      lastId.current = fresh[fresh.length - 1].id;
      setMessages((old) => merge(old, fresh));
    },
    [conversationId]
  );
  usePolling(loadNew, 3000);

  useEffect(() => {
    bottom.current?.scrollIntoView();
  }, [messages.length]);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const text = form.elements.text.value.trim();
    const file = form.elements.image.files[0];
    if (!text && !file) return;
    if (file && file.size > 1_000_000) {
      return setError("Image must be under 1 MB");
    }

    setSending(true);
    setError("");
    try {
      const imageData = file ? await readAsDataUrl(file) : null;
      const message = await api(`/conversations/${conversationId}/messages`, {
        method: "POST",
        body: { text, imageData },
      });
      setMessages((old) => merge(old, [message]));
      form.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="chat">
      <h2>{title}</h2>
      <div className="messages">
        {messages.map((m) => (
          <div key={m.id} className={m.sender.id === myId ? "bubble mine" : "bubble"}>
            <strong>{m.sender.displayName}</strong>
            {m.text && <p>{m.text}</p>}
            {m.imageData && <img src={m.imageData} alt="Sent in chat" />}
            <small>{new Date(m.createdAt).toLocaleTimeString()}</small>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      {error && <p className="error">{error}</p>}
      <form className="composer" onSubmit={handleSubmit}>
        <input name="text" placeholder="Type a message" maxLength={1000} autoComplete="off" />
        <input name="image" type="file" accept="image/png,image/jpeg,image/gif,image/webp" />
        <button disabled={sending}>Send</button>
      </form>
    </section>
  );
}