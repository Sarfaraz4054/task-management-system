import { PRIORITY_LABELS, STATUS_LABELS } from "../utils/task";

export function StatusBadge({ status }) {
  return <span className={`badge badge-status-${status}`}>{STATUS_LABELS[status]}</span>;
}

export function PriorityBadge({ priority }) {
  return <span className={`badge badge-priority-${priority}`}>{PRIORITY_LABELS[priority]} priority</span>;
}
