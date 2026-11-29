import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { useActiveSession } from '../hooks/useSession';
import { SessionLog } from '../components/SessionLog';
import { WorkflowPage } from '../components/WorkflowPage';
import { recordEvent } from '../repository';
export function EmergencyPage() {
  const session = useActiveSession();
  const events = useLiveQuery(
    () =>
      session ? db.events.where('sessionId').equals(session.id).reverse().sortBy('occurredAt') : [],
    [session?.id],
    [],
  );
  if (!session)
    return (
      <WorkflowPage eyebrow="Emergency" title="Call 911">
        <p>Start a birth session first.</p>
      </WorkflowPage>
    );
  const call = async () => {
    if (!window.confirm('Confirm call to 911?')) return;
    const confirmedAt = Date.now();
    await recordEvent({
      sessionId: session.id,
      kind: 'emergency-call',
      label: '911 call attempt',
      occurredAt: confirmedAt,
      details: { confirmedAt, status: 'dialer-open-requested' },
    });
    location.href = 'tel:911';
  };
  return (
    <WorkflowPage eyebrow="Emergency · United States" title="Call 911">
      <article className="emergency-card">
        <h2>Call emergency services</h2>
        <p>
          This logs the confirmed attempt before opening the device calling interface. The browser
          cannot confirm that a call connects.
        </p>
        <button className="danger emergency-call" onClick={call}>
          CALL 911
        </button>
      </article>
      <SessionLog events={events} />
    </WorkflowPage>
  );
}
