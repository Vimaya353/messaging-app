import { useState } from "react";
import Auth from "./Auth.jsx";
import Chat from "./Chat.jsx";

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token"));

  function login(newToken) {
    localStorage.setItem("token", newToken);
    setToken(newToken);
  }

  function logout() {
    localStorage.removeItem("token");
    setToken(null);
  }

  return token ? <Chat onLogout={logout} /> : <Auth onLogin={login} />;
}