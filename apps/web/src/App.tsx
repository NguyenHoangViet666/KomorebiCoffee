import { useEffect, useState } from 'react';

interface HealthState {
  status: string;
  service?: string;
}

export function App() {
  const [health, setHealth] = useState<HealthState | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: HealthState | null) => setHealth(data))
      .catch(() => setHealth({ status: 'unreachable' }));
  }, []);

  return (
    <main className="min-h-screen bg-paper text-ink px-6 py-16 md:px-12 flex flex-col justify-between">
      <div className="flex items-center justify-between border-b border-line pb-4">
        <span className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
          No. 00 / M0 Foundation
        </span>
        <span className="font-mono text-caption uppercase tracking-[0.2em] text-accent">
          API: {health?.status ?? 'checking...'}
        </span>
      </div>

      <section className="my-24 grid grid-cols-4 md:grid-cols-12 gap-6 items-end">
        <div className="col-span-4 md:col-span-10">
          <p className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted mb-6">
            Specialty Coffee &amp; Japanese Tea House
          </p>
          <h1 className="font-display text-display-xl tracking-tight text-ink">Komorebi</h1>
        </div>
        <div className="col-span-4 md:col-span-2 flex md:justify-end">
          <span
            aria-hidden="true"
            className="writing-vertical font-display text-2xl tracking-[0.3em] text-ink-muted"
          >
            木漏れ日
          </span>
        </div>
      </section>

      <footer className="border-t border-line pt-4 flex items-center justify-between text-xs font-mono text-ink-muted uppercase tracking-[0.18em]">
        <span>Komorebi Coffee</span>
        <span>Washi / Matcha Editorial System</span>
      </footer>
    </main>
  );
}
