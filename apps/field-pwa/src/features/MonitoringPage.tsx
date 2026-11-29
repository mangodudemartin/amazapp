import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Chart as ChartJS,
  LinearScale,
  Legend,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { db } from '../db';
import { useActiveSession } from '../hooks/useSession';
import {
  fhtBaseline,
  fhtBpm,
  fhtCycleElapsedMs,
  formatElapsed,
  latestStartInterval,
} from '@amazapp/domain';
import {
  recordEvent,
  startInterval,
  startTimedEvent,
  stopInterval,
  stopTimedEvent,
} from '../repository';
import { SessionLog } from '../components/SessionLog';
import { WorkflowPage } from '../components/WorkflowPage';
ChartJS.register(LinearScale, Legend, LineElement, PointElement, Tooltip);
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
      <WorkflowPage eyebrow="Fetal monitoring" title="Heart tones & contractions">
        <p>Start a birth session first.</p>
      </WorkflowPage>
    );
  const activeFht = intervals.find((x) => x.type === 'fht' && x.status === 'active');
  const fhtIntervals = intervals
    .filter((x) => x.type === 'fht')
    .sort((a, b) => a.startedAt - b.startedAt);
  const monitoringEvents = (events ?? [])
    .filter((x) => x.kind === 'fht-count' || x.kind === 'fht-skip')
    .sort((a, b) => a.occurredAt - b.occurredAt);
  const periodStart = Math.min(
    ...fhtIntervals.map((x) => x.startedAt),
    ...monitoringEvents.map((x) => x.occurredAt),
    session.createdAt,
  );
  const cycleElapsed = activeFht ? fhtCycleElapsedMs(activeFht.startedAt, tick) : 0;
  const ready = Boolean(activeFht && cycleElapsed >= 4500);
  const elapsed = ready ? 5 : Math.floor(cycleElapsed / 1000);
  const periodCounts = monitoringEvents.filter((x) => x.kind === 'fht-count');
  const values = periodCounts.map((x) => Number(x.details.bpm ?? fhtBpm(Number(x.details.count))));
  const contractions = intervals
    .filter((x) => x.type === 'contraction')
    .sort((a, b) => a.startedAt - b.startedAt);
  const activeContraction = contractions.find((x) => x.status === 'active');
  const frequency = latestStartInterval(contractions.map((x) => x.startedAt));
  const contractionPoints = contractions.flatMap((x) => {
    const end = x.stoppedAt ?? tick;
    return [
      { x: x.startedAt, y: 0 },
      { x: x.startedAt, y: 1 },
      { x: end, y: 1 },
      { x: end, y: 0 },
    ];
  });
  const timelineEnd = Math.max(
    periodStart + 1,
    tick,
    ...monitoringEvents.map((x) => x.occurredAt),
    ...contractionPoints.map((x) => x.x),
  );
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
    <WorkflowPage eyebrow="Fetal monitoring" title="Heart tones & contractions" clock={false}>
      <div className="monitor-timers">
        <section className={`count-state ${ready ? 'ready' : ''}`} aria-live="off">
          <div>
            <span>Heartbeat</span>
            <strong>{activeFht ? elapsed : 0}</strong>
            <small>
              {activeFht
                ? ready
                  ? 'ENTER COUNT'
                  : 'Count 5 seconds'
                : 'Ready'}
            </small>
          </div>
          <button
            className={activeFht ? 'danger' : 'light'}
            onClick={() =>
              activeFht ? stopInterval(activeFht.id) : startInterval(session.id, 'fht')
            }
          >
            {activeFht ? 'STOP' : 'START'}
          </button>
        </section>
        <section className={`contraction-controls ${activeContraction ? 'active' : ''}`}>
          <div>
            <span>Contraction</span>
            <strong>
              {activeContraction ? formatElapsed(tick - activeContraction.startedAt) : '00:00'}
            </strong>
          </div>
          <button
            className={activeContraction ? 'danger' : 'primary'}
            aria-label={activeContraction ? 'Stop contraction' : 'Start contraction'}
            onClick={() =>
              activeContraction
                ? stopTimedEvent(activeContraction.id, 'contraction-stop', 'Contraction stopped')
                : startTimedEvent(
                    session.id,
                    'contraction',
                    'contraction-start',
                    'Contraction started',
                  )
            }
          >
            {activeContraction ? 'STOP' : 'START'}
          </button>
        </section>
      </div>
      <div className="number-grid" aria-label="Fetal heart tone counts">
        {Array.from({ length: 11 }, (_, i) => i + 6).map((n) => (
          <button key={n} onClick={() => capture(n)} aria-label={`Record ${n} beats`}>
            {n}
          </button>
        ))}
        <button onClick={() => capture(null)} aria-label="Skip FHT count">
          skip
        </button>
      </div>
      <div className="monitor-summary">
        <div className="calculation heart-rate-readout">
          <span>Heart Rate</span>
          <strong>{fhtBaseline(values)?.toFixed(1) ?? '—'} bpm</strong>
        </div>
        <div className="calculation contraction-readout">
          <span>Start interval</span>
          <strong>{frequency ? formatElapsed(frequency) : '—'}</strong>
        </div>
      </div>
      <div className="chart monitor-chart" aria-label="Heart tones and contraction timeline">
        <Line
          data={{
            datasets: [
              {
                label: 'Heart rate (bpm)',
                data: periodCounts.map((x) => ({
                  x: x.occurredAt,
                  y: Number(x.details.bpm ?? fhtBpm(Number(x.details.count))),
                })),
                borderColor: '#8060a8',
                backgroundColor: '#8060a8',
                pointRadius: 4,
                tension: 0.15,
                spanGaps: false,
                yAxisID: 'heartRate',
              },
              {
                label: 'Contraction',
                data: contractionPoints,
                borderColor: '#b85f2c',
                backgroundColor: '#b85f2c',
                pointRadius: 2,
                stepped: true,
                yAxisID: 'contraction',
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            parsing: false,
            plugins: {
              legend: { display: true, labels: { boxWidth: 10, font: { size: 9 } } },
              tooltip: {
                callbacks: {
                  title: (items) =>
                    items[0]
                      ? new Date(Number(items[0].parsed.x)).toLocaleTimeString([], { hour12: false })
                      : '',
                },
              },
            },
            scales: {
              x: {
                type: 'linear',
                min: periodStart,
                max: timelineEnd,
                ticks: {
                  maxTicksLimit: 4,
                  callback: (value) =>
                    new Date(Number(value)).toLocaleTimeString([], {
                      hour12: false,
                      hour: '2-digit',
                      minute: '2-digit',
                    }),
                },
              },
              heartRate: {
                type: 'linear',
                position: 'left',
                beginAtZero: true,
                title: { display: true, text: 'BPM', font: { size: 9 } },
              },
              contraction: {
                type: 'linear',
                position: 'right',
                min: 0,
                max: 1.1,
                ticks: { display: false },
                grid: { drawOnChartArea: false },
              },
            },
          }}
        />
      </div>
      <SessionLog events={events} />
    </WorkflowPage>
  );
}
