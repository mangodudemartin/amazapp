import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { db } from '../db';
import { createSession, recordEvent } from '../repository';
import { haptic } from '../services/capabilities';
import { SessionLog } from '../components/SessionLog';
import { WorkflowPage } from '../components/WorkflowPage';
const quick = [
  'Rupture of membranes',
  'Crown',
  'Second stage',
  'Head born',
  'Birth',
  'Birth of placenta',
  'First cry',
  'First latch',
];
export function SessionPage() {
  const sessions = useLiveQuery(() => db.sessions.orderBy('createdAt').reverse().toArray(), [], []);
  const [sessionId, setSessionId] = useState('');
  const [pending, setPending] = useState(false);
  const activeSession = sessions.find((x) => x.id === sessionId) ?? sessions[0];
  const events = useLiveQuery(
    () =>
      activeSession
        ? db.events.where('sessionId').equals(activeSession.id).reverse().sortBy('occurredAt')
        : [],
    [activeSession?.id],
    [],
  );
  const save = async (label: string) => {
    if (!activeSession) return;
    setPending(true);
    try {
      await recordEvent({ sessionId: activeSession.id, kind: 'birth-event', label });
      haptic();
    } finally {
      setPending(false);
    }
  };
  const newSession = async () => {
    const session = await createSession();
    setSessionId(session.id);
  };
  if (!activeSession)
    return (
      <section className="empty">
        <p className="eyebrow">Local-first birth records</p>
        <h1>Start a birth session</h1>
        <p>No identifying information is required.</p>
        <button className="primary" onClick={newSession}>
          Start session
        </button>
      </section>
    );
  return (
    <WorkflowPage eyebrow="Birth session" title="Quick documentation">
      <div className="session-select">
        <label>
          <span>Session</span>
          <select value={activeSession.id} onChange={(e) => setSessionId(e.target.value)}>
            {sessions.map((s) => (
              <option value={s.id} key={s.id}>
                {s.label || new Date(s.createdAt).toLocaleString()}
              </option>
            ))}
          </select>
        </label>
        <button onClick={newSession}>New</button>
      </div>
      <h2 className="section-title">Quick events · every tap records</h2>
      <div className="event-grid session-quick-events">
        {quick.map((label) => (
          <button disabled={pending} key={label} onClick={() => save(label)}>
            {label}
          </button>
        ))}
      </div>
      <div className="workflow-grid session-workflow-links">
        <Link className="shoulder-link" to="/shoulder">Shoulder dystocia</Link>
        <Link className="resuscitation-link" to="/resuscitation">Resuscitation</Link>
        <Link className="hemorrhage-link" to="/pph">Postpartum hemorrhage</Link>
        <Link className="monitor-link" to="/monitor">Fetal monitor</Link>
      </div>
      <SessionLog events={events} className="session-log-fill" />
    </WorkflowPage>
  );
}
