import { useNavigate } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import { useAuth } from "../hooks/useAuth.jsx";
import { useTheme } from "../hooks/useTheme.jsx";
import { useToast } from "../hooks/useToast.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { formatDateTime } from "../utils/task";

export default function Settings() {
  usePageTitle("Settings");
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    toast.success("You have been logged out.");
    navigate("/login", { replace: true });
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Settings</h1>
          <p className="muted">Manage your profile and appearance.</p>
        </div>
      </header>

      <div className="settings-grid">
        <section className="card" aria-labelledby="profile-heading">
          <h2 id="profile-heading" className="card-title">
            Profile
          </h2>
          <div className="profile-card">
            <div className="avatar avatar-lg" aria-hidden="true">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <dl className="detail-grid detail-grid-stack">
              <div>
                <dt>Name</dt>
                <dd>{user.name}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt>Member since</dt>
                <dd>{formatDateTime(user.created_at)}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="card" aria-labelledby="appearance-heading">
          <h2 id="appearance-heading" className="card-title">
            Appearance
          </h2>
          <div className="setting-row">
            <div>
              <strong id="dark-label">Dark mode</strong>
              <p className="muted small">Easier on the eyes in low light.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={theme === "dark"}
              aria-labelledby="dark-label"
              className={`switch ${theme === "dark" ? "on" : ""}`}
              onClick={toggleTheme}
            >
              <span className="switch-knob" />
            </button>
          </div>
        </section>

        <section className="card" aria-labelledby="session-heading">
          <h2 id="session-heading" className="card-title">
            Session
          </h2>
          <p className="muted">Log out of TaskFlow on this device.</p>
          <button type="button" className="btn btn-danger-outline" onClick={handleLogout}>
            <Icon name="logout" size={18} /> Log out
          </button>
        </section>
      </div>
    </>
  );
}
