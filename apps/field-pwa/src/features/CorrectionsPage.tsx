import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { useActiveSession } from '../hooks/useSession';
import { WorkflowPage } from '../components/WorkflowPage';
import { correctEvent, deleteEvent } from '../repository';
export function CorrectionsPage() {
  const session = useActiveSession();
  const events = useLiveQuery(
    () =>
      session ? db.events.where('sessionId').equals(session.id).reverse().sortBy('occurredAt') : [],
    [session?.id],
    [],
  );
  const [editing, setEditing] = useState<string | null>(null);
  if (!session)
    return (
      <WorkflowPage eyebrow="Session record" title="Corrections">
        <p>Start a birth session first.</p>
      </WorkflowPage>
    );
  const current = events.find((x) => x.id === editing);
  return (
    <WorkflowPage eyebrow="Session record" title="Corrections">
      <article className="card compact">
        <h2>Edit session log</h2>
        <p>Saved fields replace the existing values. No correction history is shown.</p>
      </article>
      <div className="correction-table-wrap">
        <table className="correction-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Record</th>
              <th>Edit</th>
            </tr>
          </thead>
          <tbody>
            {events.map((item) => (
              <tr key={item.id}>
                <td>
                  <span className="record-date">
                    {new Date(item.occurredAt).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <time>{new Date(item.occurredAt).toLocaleTimeString([], { hour12: false })}</time>
                </td>
                <td>
                  <strong>{item.label}</strong>
                  <small>
                    {Object.entries(item.details)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(' · ')}
                  </small>
                </td>
                <td>
                  <button onClick={() => setEditing(item.id)}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {current && (
        <div className="dialog-backdrop">
          <form
            className="correction-dialog"
            onSubmit={async (e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              await correctEvent(current.id, {
                occurredAt: new Date(String(data.get('timestamp'))).getTime(),
                label: String(data.get('label')).trim(),
              });
              setEditing(null);
            }}
          >
            <header>
              <h2>Edit record</h2>
              <button type="button" aria-label="Close" onClick={() => setEditing(null)}>
                ×
              </button>
            </header>
            <label>
              Timestamp
              <input
                name="timestamp"
                type="datetime-local"
                step="1"
                defaultValue={toLocalInput(current.occurredAt)}
                required
              />
            </label>
            <label>
              Event / record
              <input name="label" defaultValue={current.label} required />
            </label>
            <footer>
              <button
                type="button"
                className="danger"
                onClick={async () => {
                  if (confirm(`Delete “${current.label}” permanently?`)) {
                    await deleteEvent(current.id);
                    setEditing(null);
                  }
                }}
              >
                Delete
              </button>
              <button className="primary" type="submit">
                Save changes
              </button>
            </footer>
          </form>
        </div>
      )}
    </WorkflowPage>
  );
}
function toLocalInput(timestamp: number) {
  const offset = new Date(timestamp).getTimezoneOffset() * 60_000;
  return new Date(timestamp - offset).toISOString().slice(0, 19);
}
