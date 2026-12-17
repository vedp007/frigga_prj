import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from './Spinner';
import Alert from './Alert';

/** Renders child routes only for logged-in users; otherwise redirects to /login and remembers where they were going. */
export default function ProtectedRoute() {
  const { user, loading, sessionError, retrySession } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner label="Checking your session..." />;
  if (sessionError) {
    return (
      <div className="container main">
        <Alert onRetry={retrySession}>{sessionError}</Alert>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/** The inverse: keeps logged-in users away from /login and /register. */
export function GuestRoute() {
  const { user, loading, sessionError } = useAuth();
  if (loading) return <Spinner />;
  if (user || sessionError) return <Navigate to="/" replace />;
  return <Outlet />;
}
