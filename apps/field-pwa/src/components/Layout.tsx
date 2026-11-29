import { NavLink, Outlet } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
const nav = [
  ['/', 'Session'],
  ['/shoulder', 'Shoulder dystocia'],
  ['/resuscitation', 'Resuscitation'],
  ['/pph', 'PPH'],
  ['/monitor', 'Fetal monitor'],
  ['/contractions', 'Contractions'],
  ['/emergency', '911'],
  ['/export', 'Export'],
  ['/corrections', 'Corrections'],
] as const;
export function Layout() {
  const pending = useLiveQuery(() => db.outbox.count(), [], 0);
  return (
    <div className="shell">
      <nav className="workflow-nav" aria-label="Birth documentation screens">
        {nav.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/'}>
            {label}
          </NavLink>
        ))}
        <span className={`nav-save-state ${pending ? 'pending' : ''}`}>
          {pending ? `${pending} pending sync` : 'Local ready'}
        </span>
      </nav>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
