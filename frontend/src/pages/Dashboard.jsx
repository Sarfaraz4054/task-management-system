import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, DonutChart } from "../components/Charts.jsx";
import Icon from "../components/Icon.jsx";
import { PriorityBadge, StatusBadge } from "../components/Badges.jsx";
import { Spinner } from "../components/Spinner.jsx";
import { EmptyState, ErrorState } from "../components/StateViews.jsx";
import StatCard from "../components/StatCard.jsx";
import { useAuth } from "../hooks/useAuth.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { getApiError } from "../services/api";
import { getDashboardStats } from "../services/taskService";
import { PRIORITY_COLORS, PRIORITY_LABELS, STATUS_COLORS, STATUS_LABELS, formatDate } from "../utils/task";

export default function Dashboard() {
  usePageTitle("Dashboard");
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setStats(await getDashboardStats());
    } catch (err) {
      setError(getApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const firstName = user.name.split(" ")[0];

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Welcome back, {firstName}</h1>
          <p className="muted">Here is how your tasks are going.</p>
        </div>
        <Link to="/tasks/new" className="btn btn-primary">
          <Icon name="plus" size={18} /> New task
        </Link>
      </header>

      {loading && <Spinner label="Loading dashboard" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && stats && (
        <>
          <section className="stats-grid" aria-label="Task statistics">
            <StatCard label="Total tasks" value={stats.total} icon="tasks" tone="accent" />
            <StatCard label="Completed" value={stats.completed} icon="check" tone="success" />
            <StatCard label="Pending" value={stats.pending} icon="clock" tone="info" />
            <StatCard label="Overdue" value={stats.overdue} icon="alert" tone="danger" />
          </section>

          {stats.total === 0 ? (
            <div className="card">
              <EmptyState
                title="No tasks yet"
                message="Create your first task and your statistics will appear here."
                action={
                  <Link to="/tasks/new" className="btn btn-primary">
                    Create a task
                  </Link>
                }
              />
            </div>
          ) : (
            <>
              <section className="dash-grid">
                <div className="card">
                  <h2 className="card-title">Completion</h2>
                  <p className="big-number">{stats.completion_percentage}%</p>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-label="Completion percentage"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={stats.completion_percentage}
                  >
                    <div className="progress-bar" style={{ width: `${stats.completion_percentage}%` }} />
                  </div>
                  <p className="muted">
                    {stats.completed} of {stats.total} tasks completed
                  </p>
                </div>

                <div className="card">
                  <h2 className="card-title">Tasks by status</h2>
                  <DonutChart
                    data={Object.entries(stats.status_breakdown).map(([key, value]) => ({
                      label: STATUS_LABELS[key],
                      value,
                      color: STATUS_COLORS[key],
                    }))}
                  />
                </div>

                <div className="card">
                  <h2 className="card-title">Tasks by priority</h2>
                  <BarChart
                    data={Object.entries(stats.priority_breakdown).map(([key, value]) => ({
                      label: PRIORITY_LABELS[key],
                      value,
                      color: PRIORITY_COLORS[key],
                    }))}
                  />
                </div>
              </section>

              <section className="card">
                <div className="card-header">
                  <h2 className="card-title">Recent tasks</h2>
                  <Link to="/tasks">View all</Link>
                </div>
                <ul className="recent-list">
                  {stats.recent_tasks.map((task) => (
                    <li key={task.id} className="recent-item">
                      <div>
                        <Link to={`/tasks/${task.id}`} className="task-title">
                          {task.title}
                        </Link>
                        <p className="muted small">{task.due_date ? `Due ${formatDate(task.due_date)}` : "No due date"}</p>
                      </div>
                      <div className="task-meta">
                        <StatusBadge status={task.status} />
                        <PriorityBadge priority={task.priority} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}
