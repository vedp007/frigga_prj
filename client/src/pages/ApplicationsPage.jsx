import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { applicationsApi } from '../api/applications';
import useDebounce from '../hooks/useDebounce';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import { SORT_OPTIONS, STATUSES, STATUS_LABELS } from '../utils/constants';
import { formatDate } from '../utils/format';

const PAGE_SIZE = 10;

export default function ApplicationsPage() {
  // Filters live in the URL so they survive refresh and can be linked to (e.g. from the dashboard).
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') ?? '';
  const sort = searchParams.get('sort') ?? '-updatedAt';
  const page = Number(searchParams.get('page')) || 1;

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const debouncedSearch = useDebounce(search);

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in changes)) next.delete('page'); // any filter change goes back to page 1
    setSearchParams(next, { replace: true });
  };

  // Sync the debounced search box into the URL.
  useEffect(() => {
    if ((searchParams.get('search') ?? '') !== debouncedSearch) updateParams({ search: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const urlSearch = searchParams.get('search') ?? '';
  useEffect(() => {
    // `ignore` prevents a slow, outdated response from overwriting a newer one.
    let ignore = false;
    applicationsApi
      .list({ status, search: urlSearch, sort, page, limit: PAGE_SIZE })
      .then((res) => {
        if (ignore) return;
        setData(res);
        setError('');
      })
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [status, urlSearch, sort, page, reloadKey]);

  const hasFilters = Boolean(status || urlSearch);

  return (
    <div className="stack">
      <div className="page-header">
        <h1>Applications</h1>
        <Link to="/applications/new" className="btn btn-primary">
          + Add application
        </Link>
      </div>

      <div className="card toolbar">
        <input
          type="search"
          placeholder="Search company, role or location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search applications"
        />
        <select value={status} onChange={(e) => updateParams({ status: e.target.value })} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => updateParams({ sort: e.target.value })} aria-label="Sort by">
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {error && <Alert onRetry={() => setReloadKey((k) => k + 1)}>{error}</Alert>}
      {!data && !error && <Spinner />}

      {data && data.items.length === 0 && (
        <div className="empty card">
          {hasFilters ? (
            <>
              <p>No applications match these filters.</p>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setSearch('');
                  setSearchParams({}, { replace: true });
                }}
              >
                Clear filters
              </button>
            </>
          ) : (
            <>
              <p>You haven&apos;t added any applications yet.</p>
              <Link to="/applications/new" className="btn btn-primary">
                Add your first application
              </Link>
            </>
          )}
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="card table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Location</th>
                  <th>Applied</th>
                  <th>Follow-up</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a._id}>
                    <td>
                      <Link to={`/applications/${a._id}`} className="strong-link">
                        {a.company}
                      </Link>
                    </td>
                    <td>{a.role}</td>
                    <td>
                      <StatusBadge status={a.status} />
                    </td>
                    <td>{a.location || '-'}</td>
                    <td>{formatDate(a.appliedDate)}</td>
                    <td>{formatDate(a.followUpDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <button type="button" className="btn btn-small" disabled={page <= 1} onClick={() => updateParams({ page: String(page - 1) })}>
              Previous
            </button>
            <span className="muted">
              Page {data.pagination.page} of {data.pagination.pages} ({data.pagination.total} total)
            </span>
            <button
              type="button"
              className="btn btn-small"
              disabled={page >= data.pagination.pages}
              onClick={() => updateParams({ page: String(page + 1) })}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
