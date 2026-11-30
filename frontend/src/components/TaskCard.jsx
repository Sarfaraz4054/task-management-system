import { Link } from "react-router-dom";
import Icon from "./Icon.jsx";
import { PriorityBadge, StatusBadge } from "./Badges.jsx";
import { formatDate, isOverdue } from "../utils/task";

export default function TaskCard({ task, onToggle, onDelete, busy }) {
  const completed = task.status === "completed";
  const overdue = isOverdue(task);

  return (
    <article className={`card task-card ${completed ? "is-done" : ""}`}>
      <input
        type="checkbox"
        className="check"
        checked={completed}
        disabled={busy}
        onChange={() => onToggle(task)}
        aria-label={`Mark "${task.title}" as ${completed ? "pending" : "completed"}`}
      />
      <div className="task-main">
        <Link to={`/tasks/${task.id}`} className="task-title">
          {task.title}
        </Link>
        {task.description && <p className="task-desc">{task.description}</p>}
        <div className="task-meta">
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
          {task.due_date && (
            <span className={`due ${overdue ? "overdue" : ""}`}>
              <Icon name="calendar" size={15} />
              {overdue ? "Overdue · " : "Due "}
              {formatDate(task.due_date)}
            </span>
          )}
        </div>
      </div>
      <div className="task-actions">
        <Link to={`/tasks/${task.id}/edit`} className="icon-btn" aria-label={`Edit "${task.title}"`}>
          <Icon name="edit" size={18} />
        </Link>
        <button
          type="button"
          className="icon-btn icon-btn-danger"
          onClick={() => onDelete(task)}
          aria-label={`Delete "${task.title}"`}
        >
          <Icon name="trash" size={18} />
        </button>
      </div>
    </article>
  );
}
