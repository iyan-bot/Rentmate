import { useState } from "react";
import CustomerPortal from "./CustomerPortal";
import AdminPortal from "./AdminPortal";
import LoginPage from "./Login";
import "./App.css";

const API_URL = "http://localhost:5000/api";

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("rentmateUser") || "null");
    } catch {
      return null;
    }
  });

  async function handleLogin(email, password) {
    const response = await fetch(`${API_URL}/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Unable to log in.");
    }

    localStorage.setItem("rentmateToken", data.token);
    localStorage.setItem("rentmateUser", JSON.stringify(data.user));
    setCurrentUser(data.user);
  }

  function handleLogout() {
    localStorage.removeItem("rentmateToken");
    localStorage.removeItem("rentmateUser");
    setCurrentUser(null);
  }

  if (!currentUser) {
    return <LoginPage onLogin={handleLogin} />;
  }

  if (currentUser.role === "Customer") {
    return <CustomerPortal user={currentUser} onLogout={handleLogout} />;
  }

  return <AdminPortal currentUser={currentUser} onLogout={handleLogout} />;
}

export default App;