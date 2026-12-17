import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { applicationsApi } from '../api/applications';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import { STATUSES, STATUS_LABELS } from '../utils/constants';
import { formatDate, relativeDays } from '../utils/format';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    applicationsApi
      .stats()
      .then((data) => {
        setStats(data);
        setError('');
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  if (error) return <Alert onRetry={load}>{error}</Alert>;
  if (!stats) return <Spinner />;

  if (stats.total === 0) {
    return (
      <div className="empty card">
        <h2>No applications yet</h2>
        <p className="muted">Add the first job you have applied to (or want to apply to) to start tracking.</p>
        <Link to="/applications/new" className="btn btn-primary">
          Add your first application
        </Link>
      </div>
    );
  }

  const maxCount = Math.max(...Object.values(stats.byStatus), 1);

  return (
    <div className="stack">
      <h1>Dashboard</h1>

      <div className="stat-grid">
        <div className="card stat">
          <span className="stat-value">{stats.total}</span>
          <span className="muted">Total applications</span>
        </div>
        <div className="card stat">
          <span className="stat-value">{stats.byStatus.interview}</span>
          <span className="muted">Interviews</span>
        </div>
        <div className="card stat">
          <span className="stat-value">{stats.byStatus.offer}</span>
          <span className="muted">Offers</span>
        </div>
        <div className="card stat" title="Share of sent applications (not wishlist) that got an interview, offer or rejection">
          <span className="stat-value">{stats.responseRate}%</span>
          <span className="muted">Response rate</span>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Pipeline</h2>
          <ul className="bars">
            {STATUSES.map((s) => (
              <li key={s}>
                <Link to={`/applications?status=${s}`} className="bar-label">
                  {STATUS_LABELS[s]}
                </Link>
                <div className="bar-track">
                  <div className={`bar-fill fill-${s}`} style={{ width: `${(stats.byStatus[s] / maxCount) * 100}%` }} />
                </div>
                <span className="bar-count">{stats.byStatus[s]}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2>Follow-ups this week</h2>
          {stats.upcomingFollowUps.length === 0 ? (
            <p className="muted">Nothing due in the next 7 days.</p>
          ) : (
            <ul className="list">
              {stats.upcomingFollowUps.map((a) => (
                <li key={a._id}>
                  <Link to={`/applications/${a._id}`}>
                    <strong>{a.company}</strong> - {a.role}
                  </Link>
                  <div className="row-meta">
                    <StatusBadge status={a.status} />
                    <span className="muted" title={formatDate(a.followUpDate)}>
                      {relativeDays(a.followUpDate)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
