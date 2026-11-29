import React, { createContext, useContext, useState } from "react";

/**
 * Authentication Context for Apex Exchange Frontend Prototype.
 */

const AuthContext = createContext(null);
const TOKEN_STORAGE_KEY = "token";
const USER_STORAGE_KEY = "currentUser";

function getStoredToken() {
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

function getUserFromToken(token) {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    const name = payload?.name || payload?.username || payload?.sub;
    const email = payload?.email || (typeof payload?.sub === "string" && payload.sub.includes("@") ? payload.sub : undefined);
    if (!name && !email) return null;
    return { name: name || email, email };
  } catch {
    return null;
  }
}

function getStoredUser() {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Ignore malformed stored user
  }
  return getUserFromToken(getStoredToken());
}

// Default demo account for immediate tester evaluation
const DEFAULT_DEMO_USERS = [
  {
    id: "usr-demo-1",
    name: "Alex Vance",
    email: "demo@apexexchange.io",
    // Kept strictly in memory during this React lifecycle for prototype login validation
    prototypePassword: "Password123"
  }
];

export function AuthProvider({ children }) {
  const demoUsers = DEFAULT_DEMO_USERS;
  const [authToken, setAuthToken] = useState(getStoredToken);
  const [currentUser, setCurrentUser] = useState(getStoredUser);

  // Simulated cash buying power for demo trading
  const [demoBalance, setDemoBalance] = useState(100000.0);

  // Simulated orders placed by the user during the session
  const [simulatedOrders, setSimulatedOrders] = useState([
    {
      id: "ord-1001",
      symbol: "GRNF",
      side: "BUY",
      type: "Limit",
      quantity: 25,
      price: 121.50,
      total: 3037.50,
      status: "Filled",
      time: "10:14:22"
    },
    {
      id: "ord-1002",
      symbol: "AURV",
      side: "BUY",
      type: "Market",
      quantity: 10,
      price: 181.90,
      total: 1819.00,
      status: "Filled",
      time: "11:02:45"
    }
  ]);

  const isAuthenticated = Boolean(authToken || currentUser);

  /**
   * Prototype login function
   */
  const login = async (email, password) => {
    // Artificial mini-delay to simulate interactive request state
    await new Promise((resolve) => setTimeout(resolve, 400));

    const normalizedEmail = email.trim().toLowerCase();
    const found = demoUsers.find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.prototypePassword === password
    );

    if (found) {
      const userObj = {
        id: found.id,
        name: found.name,
        email: found.email
      };
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userObj));
      setCurrentUser(userObj);
      return { success: true };
    }

    // Check if user exists but password mismatch
    const userExists = demoUsers.some((u) => u.email.toLowerCase() === normalizedEmail);
    if (userExists) {
      return {
        success: false,
        error: "Invalid demo credentials. For the pre-seeded account, use 'Password123'."
      };
    }

    return {
      success: false,
      error: "No demo account found with this email. Please Sign Up or click 'Use Demo Account'."
    };
  };

  const authenticate = (token, user) => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    const resolvedUser = user || getUserFromToken(token);
    if (resolvedUser) {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(resolvedUser));
    }
    setAuthToken(token);
    setCurrentUser(resolvedUser);
  };

  /**
   * Clear the current authentication state.
   */
  const logout = () => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(USER_STORAGE_KEY);
    setAuthToken(null);
    setCurrentUser(null);
  };

  /**
   * Prototype password reset simulation
   */
  const resetPassword = async (email) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return {
      success: true,
      message: `Simulated password reset email dispatched for ${email}. (Note: Prototype simulation only)`
    };
  };

  /**
   * Add a simulated order to state
   */
  const placeSimulatedOrder = (order) => {
    const newOrder = {
      id: `ord-${Date.now().toString().slice(-4)}`,
      status: order.type === "Market" ? "Filled" : "Open",
      time: new Date().toLocaleTimeString(),
      ...order
    };

    setSimulatedOrders((prev) => [newOrder, ...prev]);

    // Update demo balance if filled
    if (newOrder.status === "Filled") {
      if (newOrder.side === "BUY") {
        setDemoBalance((prev) => Math.max(0, +(prev - newOrder.total).toFixed(2)));
      } else {
        setDemoBalance((prev) => +(prev + newOrder.total).toFixed(2));
      }
    }

    return newOrder;
  };

  const cancelSimulatedOrder = (orderId) => {
    setSimulatedOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: "Cancelled" } : o))
    );
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        currentUser,
        authToken,
        demoBalance,
        simulatedOrders,
        login,
        authenticate,
        logout,
        resetPassword,
        placeSimulatedOrder,
        cancelSimulatedOrder
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
