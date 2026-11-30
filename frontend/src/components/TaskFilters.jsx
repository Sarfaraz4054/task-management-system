import Icon from "./Icon.jsx";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "../utils/task";

const SORT_OPTIONS = [
  { value: "created_at:desc", label: "Newest first" },
  { value: "created_at:asc", label: "Oldest first" },
  { value: "due_date:asc", label: "Due date: soonest" },
  { value: "due_date:desc", label: "Due date: latest" },
];

export default function TaskFilters({ filters, onChange, hideStatus = false }) {
  return (
    <div className="toolbar" role="search">
      <div className="search-box">
        <Icon name="search" size={18} />
        <label htmlFor="task-search" className="sr-only">
          Search tasks by title
        </label>
        <input
          id="task-search"
          type="search"
          placeholder="Search by title…"
          value={filters.search}
          maxLength={100}
          onChange={(e) => onChange({ search: e.target.value })}
        />
      </div>

      {!hideStatus && (
        <div className="toolbar-field">
          <label htmlFor="filter-status" className="sr-only">
            Filter by status
          </label>
          <select id="filter-status" value={filters.status} onChange={(e) => onChange({ status: e.target.value })}>
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="toolbar-field">
        <label htmlFor="filter-priority" className="sr-only">
          Filter by priority
        </label>
        <select id="filter-priority" value={filters.priority} onChange={(e) => onChange({ priority: e.target.value })}>
          <option value="">All priorities</option>
          {PRIORITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="toolbar-field">
        <label htmlFor="sort" className="sr-only">
          Sort tasks
        </label>
        <select id="sort" value={filters.sort} onChange={(e) => onChange({ sort: e.target.value })}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
