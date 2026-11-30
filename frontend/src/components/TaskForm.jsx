import { useState } from "react";
import { Link } from "react-router-dom";
import FormField, { inputProps } from "./FormField.jsx";
import { getApiError } from "../services/api";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "../utils/task";

const EMPTY = { title: "", description: "", status: "todo", priority: "medium", due_date: "" };

function validate(values) {
  const errors = {};
  if (!values.title.trim()) errors.title = "Title is required.";
  else if (values.title.trim().length > 200) errors.title = "Title must be 200 characters or fewer.";
  if (values.description.length > 2000) errors.description = "Description must be 2000 characters or fewer.";
  return errors;
}

export default function TaskForm({ initialValues, submitLabel, cancelTo, onSubmit }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const setField = (name) => (e) => setValues((v) => ({ ...v, [name]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = validate(values);
    setErrors(clientErrors);
    setFormError("");
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        title: values.title.trim(),
        description: values.description.trim() || null,
        status: values.status,
        priority: values.priority,
        due_date: values.due_date || null,
      });
    } catch (err) {
      const { message, fields } = getApiError(err);
      setErrors(fields);
      setFormError(message);
      setSubmitting(false);
    }
  }

  return (
    <form className="card form-card" onSubmit={handleSubmit} noValidate>
      {formError && (
        <div className="alert alert-error" role="alert">
          {formError}
        </div>
      )}

      <FormField id="title" label="Title" error={errors.title}>
        <input {...inputProps("title", errors.title)} value={values.title} onChange={setField("title")} maxLength={200} autoFocus required />
      </FormField>

      <FormField id="description" label="Description" error={errors.description} hint="Optional. Up to 2000 characters.">
        <textarea {...inputProps("description", errors.description)} rows={5} value={values.description} onChange={setField("description")} />
      </FormField>

      <div className="form-row">
        <FormField id="status" label="Status" error={errors.status}>
          <select {...inputProps("status", errors.status)} value={values.status} onChange={setField("status")}>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="priority" label="Priority" error={errors.priority}>
          <select {...inputProps("priority", errors.priority)} value={values.priority} onChange={setField("priority")}>
            {PRIORITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="due_date" label="Due date" error={errors.due_date}>
          <input {...inputProps("due_date", errors.due_date)} type="date" value={values.due_date} onChange={setField("due_date")} />
        </FormField>
      </div>

      <div className="form-actions">
        <Link to={cancelTo} className="btn btn-secondary">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
