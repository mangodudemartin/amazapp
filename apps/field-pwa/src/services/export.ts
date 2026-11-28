import { db } from '../db';
import type { EventRecord } from '@amazapp/contracts';
export async function sessionText(sessionId: string) {
  const [session, events, intervals] = await Promise.all([
    db.sessions.get(sessionId),
    db.events.where('sessionId').equals(sessionId).sortBy('occurredAt'),
    db.intervals.where('sessionId').equals(sessionId).toArray(),
  ]);
  if (!session) throw new Error('Session not found');
  const lines = [
    `BIRTH DOCUMENTATION — ${session.id}`,
    session.label ? `Label: ${session.label}` : '',
    `Started: ${new Date(session.createdAt).toLocaleString()}`,
    '',
    'COMPLETE CHRONOLOGY',
  ];
  for (const event of events) lines.push(format(event));
  lines.push('', 'INTERVALS');
  for (const interval of intervals)
    lines.push(
      `${new Date(interval.startedAt).toLocaleString()} — ${interval.type}${interval.label ? ` / ${interval.label}` : ''} — ${interval.status}${interval.stoppedAt ? ` through ${new Date(interval.stoppedAt).toLocaleString()}` : ''}`,
    );
  return lines.filter((x) => x !== null).join('\n');
}
function format(event: EventRecord) {
  const details = Object.entries(event.details)
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(', ');
  return `${new Date(event.occurredAt).toLocaleString()} — ${event.label}${details ? ` (${details})` : ''}`;
}
export async function shareSession(sessionId: string) {
  const text = await sessionText(sessionId);
  if (navigator.share) {
    await navigator.share({ title: 'Birth documentation record', text });
    return;
  }
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const blob = new Blob([text], { type: 'text/plain' }),
    url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = `birth-session-${sessionId}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
export async function exportPdf(sessionId: string) {
  const [{ jsPDF }, autoTable] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const pdf = new jsPDF();
  const text = await sessionText(sessionId);
  pdf.text('Complete Birth Documentation', 14, 18);
  autoTable.default(pdf, {
    startY: 26,
    body: text.split('\n').map((x) => [x]),
    styles: { fontSize: 8 },
    head: [['Session record']],
  });
  pdf.save(`birth-session-${sessionId}.pdf`);
}
