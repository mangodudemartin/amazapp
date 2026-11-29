import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db } from '../db';
import { useActiveSession } from '../hooks/useSession';
import { SessionLog } from '../components/SessionLog';
import { WorkflowPage } from '../components/WorkflowPage';
import { TimerCard } from '../components/TimerCard';
import {
  recordEvent,
  startInterval,
  startResuscitationTimer,
  startTimedEvent,
  stopInterval,
  stopTimedEvent,
} from '../repository';
const maneuvers = [
  'Gaskin',
  'McRoberts',
  'Posterior arm',
  'Woods',
  'Corkscrew',
  'Suprapubic pressure',
];
export function ShoulderDystociaPage() {
  const session = useActiveSession();
  const navigate = useNavigate();
  const intervals = useLiveQuery(
    () => (session ? db.intervals.where('sessionId').equals(session.id).toArray() : []),
    [session?.id],
    [],
  );
  const events = useLiveQuery(
    () =>
      session ? db.events.where('sessionId').equals(session.id).reverse().sortBy('occurredAt') : [],
    [session?.id],
    [],
  );
  if (!session)
    return (
      <WorkflowPage eyebrow="Birth session" title="Shoulder dystocia">
        <p>Start a birth session first.</p>
      </WorkflowPage>
    );
  const shoulder = intervals.find((x) => x.type === 'shoulder' && x.status === 'active');
  const start = async () => {
    await startInterval(session.id, 'shoulder');
    await recordEvent({
      sessionId: session.id,
      kind: 'shoulder-start',
      label: 'Shoulder dystocia — head born, body not born',
    });
  };
  const birth = async () => {
    if (!shoulder) return;
    const stopped = await stopInterval(shoulder.id);
    const endedAt = stopped.stoppedAt ?? Date.now();
    await recordEvent({
      sessionId: session.id,
      kind: 'birth-event',
      label: 'Baby born — shoulder dystocia timer completed',
      occurredAt: endedAt,
      details: {
        timerStartedAt: formatLocalTimestamp(stopped.startedAt),
        timerEndedAt: formatLocalTimestamp(endedAt),
        totalSeconds: Number(((endedAt - stopped.startedAt) / 1000).toFixed(1)),
      },
    });
    await startInterval(session.id, 'resuscitation');
    await startResuscitationTimer(session.id);
    navigate('/resuscitation');
  };
  const startManeuver = async (name: string) => {
    if (!shoulder) await start();
    await startTimedEvent(
      session.id,
      'maneuver',
      'maneuver-start',
      name,
      {},
      `${name} start`,
    );
  };
  const logManeuverOnce = async (name: string) => {
    if (!shoulder) await start();
    await recordEvent({
      sessionId: session.id,
      kind: 'maneuver-once',
      label: `${name} logged`,
      details: { captureMode: 'single-press' },
    });
  };
  return (
    <WorkflowPage eyebrow="Birth session" title="Shoulder dystocia">
      {shoulder ? (
        <TimerCard
          label="Head born · body not born"
          startedAt={shoulder.startedAt}
          actionLabel="BABY BORN"
          onStop={birth}
          tone="active"
        />
      ) : (
        <button className="primary workflow-start" onClick={start}>
          START SHOULDER TIMER
        </button>
      )}
      <h2 className="section-title">Maneuvers · start and end</h2>
      <div className="maneuver-grid">
        {maneuvers.map((name) => {
          const active = intervals.find(
            (x) => x.type === 'maneuver' && x.label === name && x.status === 'active',
          );
          return (
            <div className={`maneuver ${active ? 'active' : ''}`} key={name}>
              <strong>{name}</strong>
              <div className="split-actions">
                <button
                  disabled={Boolean(active)}
                  onClick={() => startManeuver(name)}
                >
                  Start
                </button>
                <button
                  disabled={false}
                  onClick={() =>
                    active
                      ? stopTimedEvent(active.id, 'maneuver-stop', `${name} end`)
                      : logManeuverOnce(name)
                  }
                >
                  End
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <SessionLog events={events} />
    </WorkflowPage>
  );
}
function formatLocalTimestamp(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}
