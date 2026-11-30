import Icon from "../components/Icon.jsx";

const FEATURES = [
  "Organise tasks by priority, status and due date",
  "Search, filter and sort in one click",
  "See your progress on a live dashboard",
];

export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="auth">
      <aside className="auth-brand">
        <div className="sidebar-brand">
          <span className="brand-mark">
            <Icon name="check" size={20} />
          </span>
          TaskFlow
        </div>
        <h2>Get things done, calmly.</h2>
        <ul className="feature-list">
          {FEATURES.map((f) => (
            <li key={f}>
              <Icon name="check" size={18} />
              {f}
            </li>
          ))}
        </ul>
      </aside>

      <main className="auth-panel">
        <div className="auth-card">
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
          <p className="auth-footer">{footer}</p>
        </div>
      </main>
    </div>
  );
}
