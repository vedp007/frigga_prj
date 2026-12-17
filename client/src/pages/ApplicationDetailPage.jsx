import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { applicationsApi } from '../api/applications';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import { STATUSES, STATUS_LABELS } from '../utils/constants';
import { formatDate } from '../utils/format';

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    applicationsApi
      .get(id)
      .then(({ application }) => {
        setApp(application);
        setError('');
      })
      .catch((err) => setError(err.message));
  }, [id]);

  useEffect(load, [load]);

  const changeStatus = async (status) => {
    setBusy(true);
    setActionError('');
    try {
      const { application } = await applicationsApi.update(id, { status });
      setApp(application);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete the ${app.role} application at ${app.company}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await applicationsApi.remove(id);
      navigate('/applications', { replace: true });
    } catch (err) {
      setActionError(err.message);
      setBusy(false);
    }
  };

  if (error) {
    return (
      <div className="stack">
        <Alert onRetry={load}>{error}</Alert>
        <Link to="/applications">Back to applications</Link>
      </div>
    );
  }
  if (!app) return <Spinner />;

  return (
    <div className="stack">
      <Link to="/applications" className="muted">
        &larr; All applications
      </Link>

      <div className="page-header">
        <div>
          <h1>{app.company}</h1>
          <p className="subtitle">{app.role}</p>
        </div>
        <div className="actions">
          <Link to={`/applications/${id}/edit`} className="btn">
            Edit
          </Link>
          <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={busy}>
            Delete
          </button>
        </div>
      </div>

      <Alert>{actionError}</Alert>

      <div className="grid-2">
        <section className="card">
          <h2>Details</h2>
          <dl className="details">
            <dt>Status</dt>
            <dd>
              <StatusBadge status={app.status} />
            </dd>
            <dt>Location</dt>
            <dd>{app.location || '-'}</dd>
            <dt>Salary / stipend</dt>
            <dd>{app.salary || '-'}</dd>
            <dt>Applied</dt>
            <dd>{formatDate(app.appliedDate)}</dd>
            <dt>Follow-up</dt>
            <dd>{formatDate(app.followUpDate)}</dd>
            <dt>Job posting</dt>
            <dd>
              {app.jobUrl ? (
                <a href={app.jobUrl} target="_blank" rel="noopener noreferrer">
                  Open link
                </a>
              ) : (
                '-'
              )}
            </dd>
          </dl>
          <h3>Notes</h3>
          <p className="notes">{app.notes || <span className="muted">No notes yet.</span>}</p>
        </section>

        <section className="card">
          <h2>Move to</h2>
          <div className="status-buttons">
            {STATUSES.filter((s) => s !== app.status).map((s) => (
              <button key={s} type="button" className={`btn btn-small btn-status-${s}`} disabled={busy} onClick={() => changeStatus(s)}>
                {STATUS_LABELS[s]}
              </button>
            ))}
          </div>

          <h2>Timeline</h2>
          <ol className="timeline">
            {[...app.statusHistory].reverse().map((h, i) => (
              <li key={`${h.status}-${h.changedAt}-${i}`}>
                <StatusBadge status={h.status} />
                <span className="muted">{new Date(h.changedAt).toLocaleString()}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
