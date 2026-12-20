
import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";

import AuthPage from "./AuthPage";
import LandingPage from "./LandingPage";
import Workspace from "./Workspace";

import {
  AUTH_CHANGE_EVENT,
  checkBackendHealth,
  fetchCurrentUser,
  isAuthenticated,
  logoutUser,
} from "./services/api";

import "./App.css";

function ProtectedRoute({ children, authed, checking }) {
  if (checking) {
    return <div className="app-loading">Verifying your session...</div>;
  }

  if (!authed) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function App() {
  const navigate = useNavigate();

  const [authed, setAuthed] = useState(() => isAuthenticated());
  const [sessionChecking, setSessionChecking] = useState(
    () => isAuthenticated()
  );
  const [backendStatus, setBackendStatus] = useState("checking");

  // Listen for login and logout changes
  useEffect(() => {
    const syncAuth = () => {
      const loggedIn = isAuthenticated();
      setAuthed(loggedIn);
      setSessionChecking(loggedIn);
    };

    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);
    window.addEventListener("storage", syncAuth);

    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  // Verify the saved token with the backend
  useEffect(() => {
    if (!authed) {
      setSessionChecking(false);
      return;
    }

    let active = true;

    setSessionChecking(true);

    fetchCurrentUser()
      .then(() => {
        if (active) {
          setSessionChecking(false);
        }
      })
      .catch(() => {
        if (active) {
          logoutUser();
          setAuthed(false);
          setSessionChecking(false);
        }
      });

    return () => {
      active = false;
    };
  }, [authed]);

  // Check backend health
  useEffect(() => {
    let active = true;

    checkBackendHealth()
      .then((res) => {
        if (!active) return;

        setBackendStatus(
          res?.status === "healthy" ? "connected" : "degraded"
        );
      })
      .catch(() => {
        if (active) {
          setBackendStatus("disconnected");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    logoutUser();
    navigate("/login", { replace: true });
  };

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route
        path="/login"
        element={
          sessionChecking ? (
            <div className="app-loading">Verifying your session...</div>
          ) : authed ? (
            <Navigate to="/workspace" replace />
          ) : (
            <AuthPage mode="login" />
          )
        }
      />

      <Route
        path="/signup"
        element={
          sessionChecking ? (
            <div className="app-loading">Verifying your session...</div>
          ) : authed ? (
            <Navigate to="/workspace" replace />
          ) : (
            <AuthPage mode="signup" />
          )
        }
      />

      <Route
        path="/workspace"
        element={
          <ProtectedRoute
            authed={authed}
            checking={sessionChecking}
          >
            <Workspace
              onExit={handleLogout}
              backendStatus={backendStatus}
            />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
