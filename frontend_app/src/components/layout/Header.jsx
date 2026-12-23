
import { useState, useRef, useEffect } from "react";
import {
  Search,
  Bell,
  HelpCircle,
  ChevronDown,
  Command,
  UserRound,
  Settings,
  ShieldCheck,
  LogOut
} from "lucide-react";

export default function Header({ activePage, onExit }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  // Close dropdown with Escape key
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleLogout = () => {
    setProfileOpen(false);
    onExit?.();
  };

  const handleMenuClick = (page) => {
    setProfileOpen(false);
    console.log(`${page} clicked`);
  };

  return (
    <header className="top-header">

      {/* LEFT SECTION */}
      <div className="header-left">
        <div className="breadcrumb">
          <span>Workspace</span>
          <span className="breadcrumb-divider">/</span>
          <strong>{activePage || "Dashboard"}</strong>
        </div>

        <p className="header-subtitle">
          Welcome back! Here's what's happening with your applications.
        </p>
      </div>

      {/* RIGHT SECTION */}
      <div className="header-actions">

        {/* GLOBAL SEARCH */}
        <div className="global-search">
          <Search size={17} />

          <input
            type="text"
            placeholder="Search anything..."
            aria-label="Search anything"
          />

          <span className="search-shortcut">
            <Command size={12} /> K
          </span>
        </div>

        {/* HELP */}
        <button
          className="header-icon-button"
          title="Help"
          type="button"
          aria-label="Help"
        >
          <HelpCircle size={19} />
        </button>

        {/* NOTIFICATIONS */}
        <button
          className="header-icon-button notification-button"
          title="Notifications"
          type="button"
          aria-label="Notifications"
        >
          <Bell size={19} />
          <span className="notification-dot"></span>
        </button>

        {/* PROFILE MENU */}
        <div
          className="header-profile-wrapper"
          ref={profileRef}
        >
          <button
            className={`header-profile ${
              profileOpen ? "profile-active" : ""
            }`}
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            aria-label="Open profile menu"
          >
            <div className="profile-avatar">M</div>

            <div className="profile-info">
              <strong>Mani</strong>
              <span>Admin</span>
            </div>

            <ChevronDown
              size={15}
              className={`profile-chevron ${
                profileOpen ? "rotate" : ""
              }`}
            />
          </button>

          {/* DROPDOWN */}
          {profileOpen && (
            <div className="profile-dropdown" role="menu">

              {/* USER INFORMATION */}
              <div className="dropdown-user">
                <div className="profile-avatar">M</div>

                <div className="dropdown-user-info">
                  <strong>Mani</strong>
                  <span>Administrator</span>
                </div>
              </div>

              <div className="dropdown-divider"></div>

              {/* PROFILE */}
              <button
                className="dropdown-item"
                type="button"
                role="menuitem"
                onClick={() => handleMenuClick("My Profile")}
              >
                <UserRound size={17} />
                <span>My Profile</span>
              </button>

              {/* SETTINGS */}
              <button
                className="dropdown-item"
                type="button"
                role="menuitem"
                onClick={() => handleMenuClick("Account Settings")}
              >
                <Settings size={17} />
                <span>Account Settings</span>
              </button>

              {/* SECURITY */}
              <button
                className="dropdown-item"
                type="button"
                role="menuitem"
                onClick={() => handleMenuClick("Security")}
              >
                <ShieldCheck size={17} />
                <span>Security</span>
              </button>

              <div className="dropdown-divider"></div>

              {/* LOGOUT */}
              <button
                className="dropdown-item logout-item"
                type="button"
                role="menuitem"
                onClick={handleLogout}
              >
                <LogOut size={17} />
                <span>Sign Out</span>
              </button>

            </div>
          )}
        </div>
      </div>
    </header>
  );
}
