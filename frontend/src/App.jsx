
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import TradingTerminal from "./pages/TradingTerminal";
import PortfolioPage from "./pages/PortfolioPage";
import LandingPage from "./pages/LandingPage";

// First visit logic
function HomeRedirect() {
  const introCompleted =
    sessionStorage.getItem("apex_intro_completed") === "true";

  if (!introCompleted) {
    return <LandingPage />;
  }

  // Existing ProtectedRoute handles authentication
  return (
    <ProtectedRoute>
      <TradingTerminal />
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>

          {/* First visit: Landing Page */}
          <Route path="/" element={<HomeRedirect />} />

          {/* Existing Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />

          {/* Existing Protected Trading Terminal */}
          <Route
            path="/trading"
            element={
              <ProtectedRoute>
                <TradingTerminal />
              </ProtectedRoute>
            }
          />

          {/* Protected Portfolio Page */}
          <Route
            path="/portfolio"
            element={
              <ProtectedRoute>
                <PortfolioPage />
              </ProtectedRoute>
            }
          />

          {/* Unknown routes */}
          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
