import Icon from "./Icon.jsx";

export function EmptyState({ icon = "inbox", title, message, action }) {
  return (
    <div className="state">
      <div className="state-icon">
        <Icon name={icon} size={28} />
      </div>
      <h2>{title}</h2>
      {message && <p className="muted">{message}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state" role="alert">
      <div className="state-icon state-icon-error">
        <Icon name="alert" size={28} />
      </div>
      <h2>Something went wrong</h2>
      <p className="muted">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
