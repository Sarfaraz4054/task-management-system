import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PriorityBadge, StatusBadge } from "../components/Badges.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import Icon from "../components/Icon.jsx";
import { Spinner } from "../components/Spinner.jsx";
import { ErrorState } from "../components/StateViews.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { useToast } from "../hooks/useToast.jsx";
import { getApiError } from "../services/api";
import { deleteTask, getTask, updateTaskStatus } from "../services/taskService";
import { formatDate, formatDateTime, isOverdue } from "../utils/task";

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(false);

  usePageTitle(task ? task.title : "Task");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTask(await getTask(id));
    } catch (err) {
      setError(getApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleStatus() {
    const next = task.status === "completed" ? "todo" : "completed";
    setUpdating(true);
    try {
      setTask(await updateTaskStatus(task.id, next));
      toast.success(next === "completed" ? "Task marked as completed." : "Task moved back to pending.");
    } catch (err) {
      toast.error(getApiError(err).message);
    } finally {
      setUpdating(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteTask(task.id);
      toast.success("Task deleted.");
      navigate("/tasks", { replace: true });
    } catch (err) {
      toast.error(getApiError(err).message);
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  return (
    <>
      <Link to="/tasks" className="back-link">
        <Icon name="back" size={16} /> Back to tasks
      </Link>

      {loading && <Spinner label="Loading task" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && task && (
        <article className="card detail-card">
          <div className="detail-head">
            <h1>{task.title}</h1>
            <div className="task-meta">
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
            </div>
          </div>

          <p className={task.description ? "detail-desc" : "detail-desc muted"}>
            {task.description || "No description provided."}
          </p>

          <dl className="detail-grid">
            <div>
              <dt>Due date</dt>
              <dd className={isOverdue(task) ? "overdue" : ""}>
                {formatDate(task.due_date)}
                {isOverdue(task) && " (overdue)"}
              </dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{formatDateTime(task.created_at)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatDateTime(task.updated_at)}</dd>
            </div>
          </dl>

          <div className="detail-actions">
            <button type="button" className="btn btn-primary" onClick={toggleStatus} disabled={updating}>
              <Icon name="check" size={18} />
              {task.status === "completed" ? "Mark as pending" : "Mark as completed"}
            </button>
            <Link to={`/tasks/${task.id}/edit`} className="btn btn-secondary">
              <Icon name="edit" size={18} /> Edit
            </Link>
            <button type="button" className="btn btn-danger-outline" onClick={() => setConfirmOpen(true)}>
              <Icon name="trash" size={18} /> Delete
            </button>
          </div>
        </article>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this task?"
        message={task ? `"${task.title}" will be permanently deleted. This cannot be undone.` : ""}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
