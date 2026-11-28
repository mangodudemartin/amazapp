import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { exportPdf, shareSession } from '../services/export';
export function ExportPage() {
  const sessions = useLiveQuery(() => db.sessions.orderBy('createdAt').reverse().toArray(), [], []);
  return (
    <section>
      <div className="page-head">
        <div>
          <span className="eyebrow">Local export</span>
          <h1>Complete session record</h1>
        </div>
      </div>
      {sessions.length === 0 ? (
        <p>No saved sessions.</p>
      ) : (
        sessions.map((session) => (
          <article className="export-card" key={session.id}>
            <div>
              <strong>{session.label || new Date(session.createdAt).toLocaleString()}</strong>
              <small>{session.id}</small>
            </div>
            <div className="two">
              <button onClick={() => shareSession(session.id)}>Share text</button>
              <button className="primary" onClick={() => exportPdf(session.id)}>
                PDF
              </button>
            </div>
          </article>
        ))
      )}
    </section>
  );
}
