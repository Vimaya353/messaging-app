import { useEffect, useState } from "react";
import { api } from "./api.js";

export default function Profile({ onClose }) {
  const [me, setMe] = useState(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    api("/me").then(setMe).catch((err) => setStatus(err.message));
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.target));

    try {
      setMe(await api("/me", { method: "PUT", body }));
      setStatus("Saved!");
    } catch (err) {
      setStatus(err.message);
    }
  }

  if (!me) return <p className="card">{status || "Loading..."}</p>;

  return (
    <div className="card">
      <h2>Your profile (@{me.username})</h2>
      <form onSubmit={handleSubmit}>
        <label>
          Display name
          <input name="displayName" defaultValue={me.displayName} maxLength={30} required />
        </label>
        <label>
          Bio
          <textarea name="bio" defaultValue={me.bio} maxLength={200} />
        </label>
        <label>
          Avatar image link
          <input name="avatarUrl" type="url" defaultValue={me.avatarUrl} />
        </label>
        {status && <p>{status}</p>}
        <button>Save</button>
      </form>
      <button className="link" onClick={onClose}>Close</button>
    </div>
  );
}