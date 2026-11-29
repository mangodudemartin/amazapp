import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db } from '../db';
import { useActiveSession } from '../hooks/useSession';
import { SessionLog } from '../components/SessionLog';
import { WorkflowPage } from '../components/WorkflowPage';
import { TimerCard } from '../components/TimerCard';
import { recordEvent, startResuscitationTimer, stopResuscitationTimer } from '../repository';
const actions = ['Stimulation', 'PPV', 'LMA placed', 'Suction'];
export function ResuscitationPage() {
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
      <WorkflowPage eyebrow="Birth session" title="Resuscitation">
        <p>Start a birth session first.</p>
      </WorkflowPage>
    );
  const active = intervals.find((x) => x.type === 'resuscitation' && x.status === 'active');
  const dismiss = async () => {
    if (active) await stopResuscitationTimer(active.id);
    navigate('/');
  };
  return (
    <WorkflowPage eyebrow="Birth session" title="Resuscitation">
      {active ? (
        <TimerCard
          label="Resuscitation timer"
          startedAt={active.startedAt}
          onStop={() => stopResuscitationTimer(active.id)}
          tone="resus"
        />
      ) : (
        <button
          className="primary workflow-start"
          onClick={() => startResuscitationTimer(session.id)}
        >
          START TIMER
        </button>
      )}
      <div className="event-grid">
        {actions.map((label) => (
          <button
            key={label}
            onClick={() =>
              recordEvent({
                sessionId: session.id,
                kind: 'resuscitation-action',
                label,
                details: { elapsed: active ? Date.now() - active.startedAt : 0 },
              })
            }
          >
            {label}
          </button>
        ))}
      </div>
      <button className="quiet wide" onClick={dismiss}>
        Dismiss / not needed
      </button>
      <SessionLog events={events} />
    </WorkflowPage>
  );
}
