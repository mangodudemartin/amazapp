import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js';
import { formatElapsed, latestStartInterval } from '@amazapp/domain';
import { db } from '../db';
import { useActiveSession } from '../hooks/useSession';
import { SessionLog } from '../components/SessionLog';
import { WorkflowPage } from '../components/WorkflowPage';
import { startTimedEvent, stopTimedEvent } from '../repository';
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);
export function ContractionsPage() {
  const session = useActiveSession();
  const [now, setNow] = useState(() => Date.now());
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
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  if (!session)
    return (
      <WorkflowPage eyebrow="Birth session" title="Contractions">
        <p>Start a birth session first.</p>
      </WorkflowPage>
    );
  const contractions = intervals.filter((x) => x.type === 'contraction');
  const active = contractions.find((x) => x.status === 'active');
  const frequency = latestStartInterval(
    contractions
      .filter((x) => x.startedAt)
      .sort((a, b) => a.startedAt - b.startedAt)
      .map((x) => x.startedAt),
  );
  const completed = contractions
    .filter((x) => x.stoppedAt)
    .sort((a, b) => a.startedAt - b.startedAt);
  return (
    <WorkflowPage eyebrow="Birth session" title="Contractions">
      <section className="contraction-state">
        <span>Current contraction</span>
        <strong>{active ? formatElapsed(now - active.startedAt) : '00:00'}</strong>
      </section>
      <div className="event-grid">
        <button
          className="primary"
          disabled={Boolean(active)}
          onClick={() =>
            startTimedEvent(session.id, 'contraction', 'contraction-start', 'Contraction started')
          }
        >
          Start contraction
        </button>
        <button
          disabled={!active}
          onClick={() =>
            active && stopTimedEvent(active.id, 'contraction-stop', 'Contraction stopped')
          }
        >
          Stop contraction
        </button>
      </div>
      <div className="calculation">
        <span>Latest start-to-start interval</span>
        <strong>{frequency ? formatElapsed(frequency) : '—'}</strong>
      </div>
      <div className="chart compact-chart">
        <Bar
          data={{
            labels: completed.map((x, i) => String(i + 1)),
            datasets: [
              {
                data: completed.map((x) =>
                  Math.round(((x.stoppedAt ?? x.startedAt) - x.startedAt) / 1000),
                ),
                label: 'Duration in seconds',
                backgroundColor: '#17211d',
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } },
          }}
        />
      </div>
      <SessionLog events={events} />
    </WorkflowPage>
  );
}
