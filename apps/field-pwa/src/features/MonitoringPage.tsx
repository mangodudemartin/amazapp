import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { db } from '../db';
import { fhtBaseline } from '@amazapp/domain';
import { recordEvent, startInterval, stopInterval } from '../repository';
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);
export function MonitoringPage() {
  const session = useLiveQuery(() => db.sessions.where('status').equals('active').last());
  const active = useLiveQuery(
    () =>
      session
        ? db.intervals
            .where('sessionId')
            .equals(session.id)
            .and((x) => x.type === 'fht' && x.status === 'active')
            .first()
        : undefined,
    [session?.id],
  );
  const counts = useLiveQuery(
    () =>
      session
        ? db.events
            .where('sessionId')
            .equals(session.id)
            .and((x) => x.kind === 'fht-count')
            .sortBy('occurredAt')
        : [],
    [session?.id],
  );
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  if (!session)
    return (
      <section className="empty">
        <h1>Fetal monitoring</h1>
        <p>Start a birth session first.</p>
      </section>
    );
  const elapsed = active ? Math.floor((tick - active.startedAt) / 1000) % 5 : 0;
  const ready = Boolean(active && elapsed >= 4);
  const toggle = async () => (active ? stopInterval(active.id) : startInterval(session.id, 'fht'));
  const capture = async (count: number | null) => {
    await recordEvent({
      sessionId: session.id,
      kind: count === null ? 'fht-skip' : 'fht-count',
      label: count === null ? 'FHT count skipped' : `FHT count ${count}`,
      details: count === null ? {} : { count },
    });
  };
  const values = (counts ?? []).map((x) => Number(x.details.count));
  return (
    <section>
      <div className="page-head">
        <div>
          <span className="eyebrow">Fetal monitoring</span>
          <h1>Five-second cycles</h1>
        </div>
        <button className="primary" onClick={toggle}>
          {active ? 'STOP' : 'START'}
        </button>
      </div>
      <div className={`count-state ${ready ? 'ready' : ''}`}>
        <span>{ready ? 'Enter count' : 'Count cycle'}</span>
        <strong>{active ? elapsed + 1 : 0}</strong>
        <small>{ready ? 'Last second / count complete' : 'Start monitoring to begin'}</small>
      </div>
      <div className="number-grid">
        {Array.from({ length: 11 }, (_, i) => i + 6).map((n) => (
          <button disabled={!ready} key={n} onClick={() => capture(n)}>
            {n}
          </button>
        ))}
      </div>
      <button className="wide" disabled={!ready} onClick={() => capture(null)}>
        Skip
      </button>
      <div className="calculation">
        <span>Documentation-derived baseline</span>
        <strong>{fhtBaseline(values)?.toFixed(1) ?? '—'}</strong>
      </div>
      <div className="chart">
        <Bar
          data={{
            labels: values.map((_, i) => String(i + 1)),
            datasets: [{ label: 'Recorded count', data: values, backgroundColor: '#8060a8' }],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { min: 0 } },
          }}
        />
      </div>
    </section>
  );
}
