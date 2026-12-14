import { useState } from "react";
import { api } from "./api.js";

export default function Auth({ onLogin }) {
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    const body = Object.fromEntries(new FormData(event.target));

    try {
      const path = isNew ? "/auth/register" : "/auth/login";
      const { token } = await api(path, { method: "POST", body });
      onLogin(token);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="card">
      <h1>{isNew ? "Sign up" : "Log in"}</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Username
          <input name="username" required />
        </label>
        <label>
          Password
          <input name="password" type="password" required />
        </label>
        {error && <p className="error">{error}</p>}
        <button>{isNew ? "Create account" : "Log in"}</button>
      </form>
      <button className="link" onClick={() => setIsNew(!isNew)}>
        {isNew ? "I already have an account" : "Make a new account"}
      </button>
    </main>
  );
}