import type { ReactNode } from 'react';
export function WorkflowPage({
  eyebrow,
  title,
  clock = true,
  children,
}: {
  eyebrow: string;
  title: string;
  clock?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="workflow-page">
      <header className="page-head">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
        </div>
        {clock && <time>{new Date().toLocaleTimeString([], { hour12: false })}</time>}
      </header>
      {children}
    </section>
  );
}
