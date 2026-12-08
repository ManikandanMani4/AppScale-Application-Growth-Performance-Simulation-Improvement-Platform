
import {
  Search,
  Bell,
  HelpCircle,
  ChevronDown,
  Command
} from "lucide-react";

export default function Header({ activePage }) {
  return (
    <header className="top-header">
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

      <div className="header-actions">
        <div className="global-search">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search anything..."
          />
          <span className="search-shortcut">
            <Command size={12} /> K
          </span>
        </div>

        <button className="header-icon-button" title="Help">
          <HelpCircle size={19} />
        </button>

        <button className="header-icon-button notification-button" title="Notifications">
          <Bell size={19} />
          <span className="notification-dot"></span>
        </button>

        <div className="header-profile">
          <div className="profile-avatar">M</div>
          <div className="profile-info">
            <strong>Mani</strong>
            <span>Admin</span>
          </div>
          <ChevronDown size={15} />
        </div>
      </div>
    </header>
  );
}
