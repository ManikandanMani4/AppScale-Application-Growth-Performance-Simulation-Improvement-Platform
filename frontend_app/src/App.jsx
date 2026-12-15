import React from "react";
import LandingPage from "./LandingPage";
import Workspace from "./Workspace";
import "./App.css";

function App() {
  const path = window.location.pathname;

  if (path === "/workspace") {
    return <Workspace />;
  }

  return <LandingPage />;
}

export default App;