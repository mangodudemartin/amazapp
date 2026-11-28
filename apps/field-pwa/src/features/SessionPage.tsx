import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { createSession, recordEvent, startInterval, stopInterval } from '../repository';
import { haptic, speech } from '../services/capabilities';
import { TimerCard } from '../components/TimerCard';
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
const maneuvers = [
  'Gaskin',
  'McRoberts',
  'Posterior arm',
  'Woods',
  'Corkscrew',
  'Suprapubic pressure',
];
export function SessionPage() {
  const sessions = useLiveQuery(() => db.sessions.orderBy('createdAt').reverse().toArray(), [], []);
  const [sessionId, setSessionId] = useState('');
  const activeSession = sessions.find((x) => x.id === sessionId) ?? sessions[0];
  const events = useLiveQuery(
    () =>
      activeSession
        ? db.events.where('sessionId').equals(activeSession.id).reverse().sortBy('occurredAt')
        : [],
    [activeSession?.id],
  );
  const intervals = useLiveQuery(
    () => (activeSession ? db.intervals.where('sessionId').equals(activeSession.id).toArray() : []),
    [activeSession?.id],
  );
  const [pending, setPending] = useState(false);
  const save = async (fn: () => Promise<unknown>) => {
    try {
      setPending(true);
      await fn();
      haptic();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Unable to save locally');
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
        <p>No identifying information is required. Add a non-identifying label later if needed.</p>
        <button className="primary" onClick={newSession}>
          Start session
        </button>
      </section>
    );
  const run = (kind: Parameters<typeof recordEvent>[0]['kind'], label: string, details = {}) =>
    save(() => recordEvent({ sessionId: activeSession.id, kind, label, details }));
  const shoulder = intervals?.find((x) => x.type === 'shoulder' && x.status === 'active');
  const resus = intervals?.find((x) => x.type === 'resuscitation' && x.status === 'active');
  const toggle = (type: 'shoulder' | 'resuscitation', label: string) =>
    save(async () => {
      const active = intervals?.find((x) => x.type === type && x.status === 'active');
      if (active) await stopInterval(active.id);
      else {
        await startInterval(activeSession.id, type);
        await recordEvent({
          sessionId: activeSession.id,
          kind: type === 'shoulder' ? 'shoulder-start' : 'resuscitation-start',
          label,
        });
        speech.announce(`${label} timer started`);
      }
    });
  return (
    <section>
      <div className="page-head">
        <div>
          <span className="eyebrow">Birth session</span>
          <h1>Quick documentation</h1>
        </div>
        <time>{new Date().toLocaleTimeString([], { hour12: false })}</time>
      </div>
      <div className="session-select">
        <label>
          Session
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
      <div className="global-timers">
        {shoulder && (
          <TimerCard
            label="Shoulder dystocia"
            startedAt={shoulder.startedAt}
            onStop={() => void save(() => stopInterval(shoulder.id))}
          />
        )}{' '}
        {resus && (
          <TimerCard
            label="Resuscitation"
            startedAt={resus.startedAt}
            onStop={() => void save(() => stopInterval(resus.id))}
          />
        )}
      </div>
      <div className="section-title">Every press records</div>
      <div className="event-grid">
        {quick.map((label) => (
          <button disabled={pending} key={label} onClick={() => run('birth-event', label)}>
            {label}
          </button>
        ))}
      </div>
      <button
        className="danger wide"
        onClick={() =>
          window.confirm('Confirm call to 911?') &&
          save(async () => {
            await recordEvent({
              sessionId: activeSession.id,
              kind: 'emergency-call',
              label: '911 call confirmed',
              details: { status: 'dialer-open-requested' },
            });
            location.href = 'tel:911';
          })
        }
      >
        CALL 911
      </button>
      <div className="workflow-grid">
        <button onClick={() => void toggle('shoulder', 'Shoulder dystocia')}>
          {shoulder ? 'Stop shoulder timer' : 'Shoulder dystocia'}
        </button>
        <button onClick={() => void toggle('resuscitation', 'Resuscitation')}>
          {resus ? 'Stop resuscitation timer' : 'Resuscitation'}
        </button>
      </div>
      {shoulder && (
        <section className="maneuvers">
          <div className="section-title">Maneuvers · one tap records</div>
          <div className="event-grid">
            {maneuvers.map((label) => (
              <button
                key={label}
                onClick={() => run('maneuver-once', label, { captureMode: 'single-press' })}
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      )}
      <div className="section-title">Session log</div>
      <div className="log">
        {events?.length ? (
          events.map((event) => (
            <article key={event.id}>
              <time>{new Date(event.occurredAt).toLocaleTimeString([], { hour12: false })}</time>
              <div>
                <strong>{event.label}</strong>
                <small>
                  {Object.entries(event.details)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' · ')}
                </small>
              </div>
            </article>
          ))
        ) : (
          <p>No entries yet.</p>
        )}
      </div>
    </section>
  );
}
