import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../../app/AuthContext";
import { notify } from "../../lib/notify";

const links = [
  { to: "/app/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/app/events", label: "Events", icon: CalendarDays },
];
export function Shell() {
  const { organization, logout } = useAuth();
  const nav = useNavigate();
  const [mobile, setMobile] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileViewport, setMobileViewport] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 720px)");
    const update = () => setMobileViewport(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const toggleNavigation = () => {
    if (mobileViewport) setMobile((isOpen) => !isOpen);
    else setCollapsed((isCollapsed) => !isCollapsed);
  };
  const closeMobileNavigation = () => setMobile(false);
  const closeSidebar = () => {
    if (mobileViewport) setMobile(false);
    else setCollapsed(true);
  };
  useEffect(() => {
    if (!mobile) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMobileNavigation();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobile]);
  const signOut = async () => {
    try {
      await logout();
      nav("/");
    } catch {
      notify.error("Could not sign out. Try again.");
    }
  };
  return (
    <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
      <aside className={`sidebar ${mobile ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <NavLink className="brand-lockup" to="/app/dashboard">
            <span className="brand-mark">g</span>
            <span className="brand-lockup-text">gather</span>
          </NavLink>
          <button
            className="icon-button sidebar-close"
            type="button"
            aria-label={mobileViewport ? "Close menu" : "Hide sidebar"}
            onClick={closeSidebar}
          >
            <X size={19} />
          </button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={closeMobileNavigation}
              className={({ isActive }) =>
                `side-link ${isActive ? "side-link-active" : ""}`
              }
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-rule" />
        <div className="workspace-label">MANAGE</div>
        <div className="side-hint">
          <div className="side-hint-icon">
            <Settings2 size={18} />
          </div>
          <strong>Pick an event</strong>
          <span>Choose an event to edit its page, tickets and attendees.</span>
          <NavLink to="/app/events">
            Browse events <ChevronDown size={14} />
          </NavLink>
        </div>
        <div className="sidebar-bottom">
          <div className="avatar">
            {organization?.name?.slice(0, 1).toUpperCase() || "G"}
          </div>
          <div className="account-copy">
            <strong>{organization?.name || "Workspace"}</strong>
            <span>{organization?.email}</span>
          </div>
          <div className="account-menu">
            <button
              className="icon-button"
              aria-label="Account menu"
              onClick={() => setMenu(!menu)}
            >
              <ChevronDown size={16} />
            </button>
            {menu && (
              <div className="dropdown-menu">
                <button onClick={signOut}>
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
      {mobile && (
        <button
          className="mobile-scrim"
          type="button"
          aria-label="Close navigation"
          onClick={closeMobileNavigation}
        />
      )}
      <main className="main-area">
        <header className="topbar">
          <button
            className="icon-button navigation-toggle"
            aria-label={
              mobileViewport
                ? mobile
                  ? "Close navigation"
                  : "Open navigation"
                : collapsed
                  ? "Show sidebar"
                  : "Hide sidebar"
            }
            title={
              mobileViewport
                ? mobile
                  ? "Close navigation"
                  : "Open navigation"
                : collapsed
                  ? "Show sidebar"
                  : "Hide sidebar"
            }
            onClick={toggleNavigation}
          >
            <Menu className="navigation-mobile-icon" size={19} />
            {collapsed ? (
              <PanelLeftOpen className="navigation-desktop-icon" size={18} />
            ) : (
              <PanelLeftClose className="navigation-desktop-icon" size={18} />
            )}
          </button>
          <span className="topbar-context">Event studio</span>
          <div className="topbar-actions">
            <span className="topbar-dot" />
            Event workspace
          </div>
        </header>
        <div className="main-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
export function MarketingHeader() {
  const { organization } = useAuth();
  return (
    <header className="marketing-header">
      <NavLink className="brand-lockup" to="/">
        <span className="brand-mark">g</span> gather
      </NavLink>
      <div className="marketing-links">
        <NavLink to="/events">Events</NavLink>
        <NavLink to={organization ? "/app/dashboard" : "/login"}>
          {organization ? "Dashboard" : "Sign in"}
        </NavLink>
        <NavLink className="button button-dark" to="/signup">
          Create your event <Plus size={15} />
        </NavLink>
      </div>
    </header>
  );
}
