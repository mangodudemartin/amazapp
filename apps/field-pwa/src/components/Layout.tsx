import { Link, NavLink, Outlet } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
export function Layout() {
  const pending = useLiveQuery(() => db.outbox.count(), [], 0);
  return (
    <div className="shell">
      <header className="top">
        <Link to="/" className="brand">
          Birth documentation
        </Link>
        <span className={`sync-state ${pending ? 'pending' : ''}`}>
          {pending ? `${pending} pending` : 'Local ready'}
        </span>
      </header>
      <main>
        <Outlet />
      </main>
      <nav className="main-nav">
        <NavLink to="/">Session</NavLink>
        <NavLink to="/monitor">Monitor</NavLink>
        <NavLink to="/export">Export</NavLink>
        <NavLink to="/settings">Settings</NavLink>
      </nav>
    </div>
  );
}
