import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import { Spinner } from "../components/Spinner.jsx";
import { ErrorState } from "../components/StateViews.jsx";
import TaskForm from "../components/TaskForm.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { useToast } from "../hooks/useToast.jsx";
import { getApiError } from "../services/api";
import { createTask, getTask, updateTask } from "../services/taskService";

export default function TaskFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  usePageTitle(editing ? "Edit task" : "New task");

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(editing);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!editing) return;
    setLoading(true);
    setError("");
    try {
      setTask(await getTask(id));
    } catch (err) {
      setError(getApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [editing, id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(payload) {
    if (editing) {
      await updateTask(id, payload);
      toast.success("Task updated.");
      navigate(`/tasks/${id}`);
    } else {
      const created = await createTask(payload);
      toast.success("Task created.");
      navigate(`/tasks/${created.id}`);
    }
  }

  const cancelTo = editing ? `/tasks/${id}` : "/tasks";

  return (
    <>
      <Link to={cancelTo} className="back-link">
        <Icon name="back" size={16} /> Back
      </Link>
      <header className="page-header">
        <h1>{editing ? "Edit task" : "New task"}</h1>
      </header>

      {loading && <Spinner label="Loading task" />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && (!editing || task) && (
        <TaskForm
          initialValues={
            task
              ? {
                  title: task.title,
                  description: task.description || "",
                  status: task.status,
                  priority: task.priority,
                  due_date: task.due_date || "",
                }
              : undefined
          }
          submitLabel={editing ? "Save changes" : "Create task"}
          cancelTo={cancelTo}
          onSubmit={handleSubmit}
        />
      )}
    </>
  );
}
