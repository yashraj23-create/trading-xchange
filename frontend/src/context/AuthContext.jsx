import { createContext, useContext, useEffect, useState } from "react";
import { request } from "../services/apiClient";

const AuthContext = createContext(null);
const TOKEN_KEY = "token";

function readSession(token) {
  try {
    const parts = token?.split(".");
    if (parts?.length !== 3) return null;
    const claims = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (!claims.sub || !Number.isFinite(claims.exp) || claims.exp * 1000 <= Date.now()) return null;
    return {
      token,
      expiresAt: claims.exp * 1000,
      user: { name: claims.username || claims.sub, email: claims.sub },
    };
  } catch {
    return null;
  }
}

function logoutFromStorage() {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("currentUser");
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() =>
    readSession(sessionStorage.getItem(TOKEN_KEY)) || readSession(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => {
      if (sessionStorage.getItem(TOKEN_KEY) === session.token) sessionStorage.removeItem(TOKEN_KEY);
      if (localStorage.getItem(TOKEN_KEY) === session.token) localStorage.removeItem(TOKEN_KEY);
      setSession(current => current === session ? null : current);
    }, Math.max(0, session.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [session]);

  function authenticate(token, remember = false) {
    const next = readSession(token);
    if (!next) throw new Error("The server did not return a valid session.");
    logoutFromStorage();
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
    setSession(next);
  }

  async function login(email, password, remember) {
    const response = await request("/user/login", {
      method: "POST",
      headers: { "ngrok-skip-browser-warning": "true" },
      body: { email: email.trim(), password },
    });
    authenticate(typeof response === "string" ? response.trim() : response?.token, remember);
  }

  function logout() {
    logoutFromStorage();
    setSession(null);
  }

  // The password-reset page currently offers a simulation.
  async function resetPassword(email) {
    await new Promise(resolve => setTimeout(resolve, 400));
    return { success: true, message: `Simulated password reset email for ${email}.` };
  }

  return (
    <AuthContext.Provider value={{
      isAuthenticated: Boolean(session),
      authToken: session?.token ?? null,
      currentUser: session?.user ?? null,
      login, authenticate, logout, resetPassword,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
