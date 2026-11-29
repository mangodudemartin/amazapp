import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { db } from '../db';
import { useActiveSession } from '../hooks/useSession';
import { fhtBaseline, fhtBpm, fhtCycleElapsedMs } from '@amazapp/domain';
import {
  recordEvent,
  startInterval,
  stopInterval,
} from '../repository';
import { SessionLog } from '../components/SessionLog';
import { WorkflowPage } from '../components/WorkflowPage';
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);
export function MonitoringPage() {
  const session = useActiveSession();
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
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 50);
    return () => clearInterval(id);
  }, []);
  if (!session)
    return (
      <WorkflowPage eyebrow="Fetal monitoring" title="Five-second cycles">
        <p>Start a birth session first.</p>
      </WorkflowPage>
    );
  const active = intervals.find((x) => x.type === 'fht' && x.status === 'active');
  const latestPeriod = intervals
    .filter((x) => x.type === 'fht')
    .sort((a, b) => b.startedAt - a.startedAt)[0];
  const periodEvents = (events ?? []).filter(
    (x) =>
      (x.kind === 'fht-count' || x.kind === 'fht-skip') &&
      (!latestPeriod || x.occurredAt >= latestPeriod.startedAt) &&
      (!latestPeriod?.stoppedAt || x.occurredAt <= latestPeriod.stoppedAt),
  );
  const cycleElapsed = active ? fhtCycleElapsedMs(active.startedAt, tick) : 0;
  const ready = Boolean(active && cycleElapsed >= 4500);
  const elapsed = ready ? 5 : Math.floor(cycleElapsed / 1000);
  const periodCounts = periodEvents.filter((x) => x.kind === 'fht-count').reverse();
  const values = periodCounts.map((x) => Number(x.details.bpm ?? fhtBpm(Number(x.details.count))));
  const capture = async (count: number | null) => {
    const bpm = count === null ? null : fhtBpm(count);
    await recordEvent({
      sessionId: session.id,
      kind: count === null ? 'fht-skip' : 'fht-count',
      label: count === null ? 'FHT count skipped' : `FHT ${bpm} bpm`,
      details: count === null ? {} : { count, bpm },
    });
  };
  return (
    <WorkflowPage eyebrow="Fetal monitoring" title="Five-second cycles" clock={false}>
      <section className={`count-state ${ready ? 'ready' : ''}`}>
        <div>
          <span>5-second count cycle</span>
          <strong>{active ? elapsed : 0}</strong>
          <small>
            {active
              ? ready
                ? 'ENTER COUNT · final moment'
                : 'Count beats now · entry always available'
              : 'Ready to monitor'}
          </small>
        </div>
        <button
          className={active ? 'danger' : 'light'}
          onClick={() => (active ? stopInterval(active.id) : startInterval(session.id, 'fht'))}
        >
          {active ? 'STOP' : 'START'}
        </button>
      </section>
      <div className="number-grid">
        {Array.from({ length: 11 }, (_, i) => i + 6).map((n) => (
          <button key={n} onClick={() => capture(n)} aria-label={`Record ${n} beats`}>
            {n}
          </button>
        ))}
        <button onClick={() => capture(null)} aria-label="Skip FHT count">
          -
        </button>
      </div>
      <div className="calculation heart-rate-readout">
        <span>Heart Rate</span>
        <strong>{fhtBaseline(values)?.toFixed(1) ?? '—'} bpm</strong>
      </div>
      <div className="chart">
        <Bar
          data={{
            labels: values.map((_, i) => String(i + 1)),
            datasets: [{ label: 'Heart rate (bpm)', data: values, backgroundColor: '#8060a8' }],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              y: {
                min: 0,
                title: { display: true, text: 'BPM' },
              },
            },
          }}
        />
      </div>
      <SessionLog events={events} />
    </WorkflowPage>
  );
}
