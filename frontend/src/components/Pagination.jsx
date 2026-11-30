export default function Pagination({ page, pages, total, onPage }) {
  if (pages <= 1) return <p className="muted pagination-note">{total} task{total === 1 ? "" : "s"}</p>;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => onPage(page - 1)} disabled={page <= 1}>
        Previous
      </button>
      <span className="muted" aria-live="polite">
        Page {page} of {pages} · {total} tasks
      </span>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => onPage(page + 1)} disabled={page >= pages}>
        Next
      </button>
    </nav>
  );
}
