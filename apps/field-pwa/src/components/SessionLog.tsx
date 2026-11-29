import type { EventRecord } from '@amazapp/contracts';
export function SessionLog({
  events,
  className = '',
}: {
  events: EventRecord[];
  className?: string;
}) {
  return (
    <div className={`session-log ${className}`.trim()} aria-label="Session log" tabIndex={0}>
      {events.length ? (
        events.map((event) => (
          <article key={event.id}>
            <time>{new Date(event.occurredAt).toLocaleTimeString([], { hour12: false })}</time>
            <div>
              <strong>{event.label}</strong>
              {Object.keys(event.details).length > 0 && (
                <small>{formatDetails(event.details)}</small>
              )}
            </div>
          </article>
        ))
      ) : (
        <p className="log-empty">No entries yet.</p>
      )}
    </div>
  );
}
function formatDetails(details: Record<string, unknown>) {
  return Object.entries(details)
    .filter(([, value]) => value !== '')
    .map(([key, value]) => `${label(key)}: ${value}`)
    .join(' · ');
}
function label(value: string) {
  return value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (x) => x.toUpperCase());
}
