
import { useState } from "react";

import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";
import Dashboard from "./pages/Dashboard";

import {
  Layers,
  Sparkles,
  ArrowLeft,
} from "lucide-react";

import "./App.css";

function PlaceholderPage({ page, onBack }) {
  return (
    <div className="placeholder-page">
      <div className="placeholder-icon">
        <Sparkles size={30} />
      </div>

      <h1>{page}</h1>

      <p>
        This AppScale module is being prepared.
        Its functionality will be implemented in the next development stages.
      </p>

      <button className="primary-button" onClick={onBack}>
        <ArrowLeft size={17} />
        Back to Dashboard
      </button>
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  const handleNavigation = (page) => {
    setActivePage(page);
  };

  return (
    <div className="app-container">
      <Sidebar
        activePage={activePage}
        setActivePage={handleNavigation}
      />

      <main className="main-content">
        <Header activePage={activePage} />

        <div className="page-content">
          {activePage === "Dashboard" ? (
            <Dashboard />
          ) : (
            <PlaceholderPage
              page={activePage}
              onBack={() => setActivePage("Dashboard")}
            />
          )}
        </div>

        <footer className="app-footer">
          <span>
            <Layers size={14} />
            AppScale
          </span>
          <span>Predict Growth. Simulate Performance. Improve Applications.</span>
          <span>Version 1.0.0</span>
        </footer>
      </main>
    </div>
  );
}
