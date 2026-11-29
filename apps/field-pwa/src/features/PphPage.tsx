import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { useActiveSession } from '../hooks/useSession';
import { SessionLog } from '../components/SessionLog';
import { WorkflowPage } from '../components/WorkflowPage';
import { recordEblIncrement, recordEvent } from '../repository';
const medications = [
  ['Pitocin', '10 mL'],
  ['Pitocin #2', '10 mL'],
  ['Cytotec / misoprostol', 'Preset'],
  ['Methergine', 'Preset'],
] as const;
export function PphPage() {
  const session = useActiveSession();
  const [tone, setTone] = useState('Firm');
  const [position, setPosition] = useState('1 below umbilicus');
  const events = useLiveQuery(
    () =>
      session ? db.events.where('sessionId').equals(session.id).reverse().sortBy('occurredAt') : [],
    [session?.id],
    [],
  );
  if (!session)
    return (
      <WorkflowPage eyebrow="Birth session" title="Postpartum hemorrhage">
        <p>Start a birth session first.</p>
      </WorkflowPage>
    );
  const total = events
    .filter((x) => x.kind === 'ebl-increment')
    .reduce((sum, x) => sum + Number(x.details.addedMl || 0), 0);
  return (
    <WorkflowPage eyebrow="Birth session" title="Postpartum hemorrhage">
      <section className="ebl-state">
        <span>Running estimated blood loss</span>
        <strong>{total} mL</strong>
      </section>
      <div className="ebl-grid">
        {[25, 50, 100, 250].map((amount) => (
          <button key={amount} onClick={() => recordEblIncrement(session.id, amount)}>
            +{amount} mL
          </button>
        ))}
      </div>
      <div className="select-grid">
        <label>
          <span>Uterine tone</span>
          <select value={tone} onChange={(e) => setTone(e.target.value)}>
            <option>Firm</option>
            <option>Boggy</option>
          </select>
        </label>
        <label>
          <span>Uterine position</span>
          <select value={position} onChange={(e) => setPosition(e.target.value)}>
            <option>1 below umbilicus</option>
            <option>2 below umbilicus</option>
            <option>3 below umbilicus</option>
          </select>
        </label>
      </div>
      <button
        className="wide"
        onClick={() =>
          recordEvent({
            sessionId: session.id,
            kind: 'uterine-assessment',
            label: 'Uterine assessment',
            details: { tone, position },
          })
        }
      >
        Save tone / level
      </button>
      <h2 className="section-title">Fixed medications</h2>
      <div className="event-grid session-quick-events medication-grid">
        {medications.map(([name, dose]) => (
          <button
            key={name}
            onClick={() =>
              recordEvent({
                sessionId: session.id,
                kind: 'medication',
                label: name,
                details: { dose },
              })
            }
          >
            {name}
            <small>{dose}</small>
          </button>
        ))}
      </div>
      <SessionLog events={events} />
    </WorkflowPage>
  );
}
