import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="app">
      <header className="topbar">
        <div className="container topbar-inner">
          <NavLink to="/" className="brand">
            ApplyTrack
          </NavLink>
          <nav className="nav">
            <NavLink to="/" end>
              Dashboard
            </NavLink>
            <NavLink to="/applications" end>
              Applications
            </NavLink>
            <NavLink to="/applications/new" className="btn btn-primary btn-small">
              + New
            </NavLink>
          </nav>
          <div className="user-menu">
            <span className="muted">Hi, {user?.name?.split(' ')[0]}</span>
            <button type="button" className="btn btn-ghost btn-small" onClick={logout}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="container main">
        <Outlet />
      </main>
    </div>
  );
}
