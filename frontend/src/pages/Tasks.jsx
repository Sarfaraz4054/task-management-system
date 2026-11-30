import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import Icon from "../components/Icon.jsx";
import Pagination from "../components/Pagination.jsx";
import { Spinner } from "../components/Spinner.jsx";
import { EmptyState, ErrorState } from "../components/StateViews.jsx";
import TaskCard from "../components/TaskCard.jsx";
import TaskFilters from "../components/TaskFilters.jsx";
import useDebounce from "../hooks/useDebounce.js";
import usePageTitle from "../hooks/usePageTitle.js";
import { useToast } from "../hooks/useToast.jsx";
import { getApiError } from "../services/api";
import { deleteTask, listTasks, updateTaskStatus } from "../services/taskService";

const PAGE_SIZE = 8;

export default function Tasks({ completedOnly = false }) {
  usePageTitle(completedOnly ? "Completed Tasks" : "My Tasks");
  const toast = useToast();

  const [filters, setFilters] = useState({ search: "", status: "", priority: "", sort: "created_at:desc" });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const debouncedSearch = useDebounce(filters.search, 350);
  const hasFilters = Boolean(filters.search || filters.status || filters.priority);

  // Fetch whenever a filter, the page, or reloadKey changes. The AbortController cancels
  // an outdated request so a slow old response can never overwrite a newer one.
  useEffect(() => {
    const controller = new AbortController();
    const [sort_by, order] = filters.sort.split(":");
    setLoading(true);
    setError("");

    listTasks(
      {
        search: debouncedSearch.trim() || undefined,
        status: completedOnly ? "completed" : filters.status || undefined,
        priority: filters.priority || undefined,
        sort_by,
        order,
        page,
        page_size: PAGE_SIZE,
      },
      controller.signal
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted || axios.isCancel(err)) return;
        setError(getApiError(err).message);
        setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedSearch, filters.status, filters.priority, filters.sort, page, completedOnly, reloadKey]);

  // If we deleted the last item on a page, step back one page.
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage((p) => p - 1);
  }, [data, page]);

  function changeFilters(patch) {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  }

  async function handleToggle(task) {
    const next = task.status === "completed" ? "todo" : "completed";
    setBusyId(task.id);
    try {
      await updateTaskStatus(task.id, next);
      toast.success(next === "completed" ? "Task marked as completed." : "Task moved back to pending.");
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getApiError(err).message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await deleteTask(taskToDelete.id);
      toast.success("Task deleted.");
      setTaskToDelete(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getApiError(err).message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>{completedOnly ? "Completed Tasks" : "My Tasks"}</h1>
          <p className="muted">
            {completedOnly ? "Everything you have finished." : "Search, filter and manage all of your tasks."}
          </p>
        </div>
        {!completedOnly && (
          <Link to="/tasks/new" className="btn btn-primary">
            <Icon name="plus" size={18} /> New task
          </Link>
        )}
      </header>

      <TaskFilters filters={filters} onChange={changeFilters} hideStatus={completedOnly} />

      {loading && !data && <Spinner label="Loading tasks" />}
      {error && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!error && data && (
        <div className={loading ? "list-loading" : ""} aria-busy={loading}>
          {data.items.length === 0 ? (
            <div className="card">
              {hasFilters ? (
                <EmptyState
                  icon="search"
                  title="No matching tasks"
                  message="Try a different search or clear your filters."
                  action={
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => changeFilters({ search: "", status: "", priority: "" })}
                    >
                      Clear filters
                    </button>
                  }
                />
              ) : (
                <EmptyState
                  title={completedOnly ? "Nothing completed yet" : "No tasks yet"}
                  message={
                    completedOnly
                      ? "Finished tasks will show up here."
                      : "Create your first task to get started."
                  }
                  action={
                    !completedOnly && (
                      <Link to="/tasks/new" className="btn btn-primary">
                        Create a task
                      </Link>
                    )
                  }
                />
              )}
            </div>
          ) : (
            <>
              <div className="task-list">
                {data.items.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    busy={busyId === task.id}
                    onToggle={handleToggle}
                    onDelete={setTaskToDelete}
                  />
                ))}
              </div>
              <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Delete this task?"
        message={taskToDelete ? `"${taskToDelete.title}" will be permanently deleted. This cannot be undone.` : ""}
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </>
  );
}
