import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import FormField, { inputProps } from "../components/FormField.jsx";
import AuthLayout from "../layouts/AuthLayout.jsx";
import { useAuth } from "../hooks/useAuth.jsx";
import { useToast } from "../hooks/useToast.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { getApiError } from "../services/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = "Name must be at least 2 characters.";
  if (!EMAIL_PATTERN.test(f.email.trim())) e.email = "Enter a valid email address.";
  if (f.password.length < 8) e.password = "Password must be at least 8 characters.";
  else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password))
    e.password = "Password must contain at least one letter and one number.";
  if (f.confirm !== f.password) e.confirm = "Passwords do not match.";
  return e;
}

export default function Register() {
  usePageTitle("Create account");
  const { user, loading, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to="/dashboard" replace />;

  const setField = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = validate(form);
    setErrors(clientErrors);
    setFormError("");
    if (Object.keys(clientErrors).length) return;

    setSubmitting(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      toast.success("Account created. Welcome to TaskFlow!");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const { message, fields } = getApiError(err);
      setErrors(fields);
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already registered? <Link to="/login">Log in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        )}
        <FormField id="name" label="Name" error={errors.name}>
          <input {...inputProps("name", errors.name)} autoComplete="name" value={form.name} onChange={setField("name")} maxLength={100} autoFocus />
        </FormField>
        <FormField id="email" label="Email" error={errors.email}>
          <input {...inputProps("email", errors.email)} type="email" autoComplete="email" value={form.email} onChange={setField("email")} />
        </FormField>
        <FormField id="password" label="Password" error={errors.password} hint="At least 8 characters, with a letter and a number.">
          <input {...inputProps("password", errors.password)} type="password" autoComplete="new-password" value={form.password} onChange={setField("password")} />
        </FormField>
        <FormField id="confirm" label="Confirm password" error={errors.confirm}>
          <input {...inputProps("confirm", errors.confirm)} type="password" autoComplete="new-password" value={form.confirm} onChange={setField("confirm")} />
        </FormField>
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}
