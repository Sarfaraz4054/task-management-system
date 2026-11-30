import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
  withCredentials: true, // send the HTTP-only auth cookie with every request
  headers: { "Content-Type": "application/json" },
});

// The CSRF token is kept in memory (never localStorage) and echoed in a header.
let csrfToken = null;
export function setCsrfToken(token) {
  csrfToken = token;
}

let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

const SAFE_METHODS = ["get", "head", "options"];

api.interceptors.request.use((config) => {
  const method = (config.method || "get").toLowerCase();
  if (csrfToken && !SAFE_METHODS.includes(method)) {
    config.headers["X-CSRF-Token"] = csrfToken;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    // Session expired while using the app: send the user back to the login screen.
    if (error.response?.status === 401 && !url.startsWith("/auth/") && onUnauthorized) {
      onUnauthorized();
    }
    return Promise.reject(error);
  }
);

/** Turns any axios error into { message, fields } that the UI can show. */
export function getApiError(error) {
  if (!error.response) {
    return { message: "Cannot reach the server. Check your connection and try again.", fields: {} };
  }
  const data = error.response.data || {};
  const fields = {};
  if (Array.isArray(data.errors)) {
    data.errors.forEach((e) => {
      if (!fields[e.field]) fields[e.field] = e.message;
    });
  }
  const message =
    Object.keys(fields).length > 0
      ? "Please fix the highlighted fields."
      : typeof data.detail === "string"
        ? data.detail
        : "Something went wrong. Please try again.";
  return { message, fields };
}

export default api;
