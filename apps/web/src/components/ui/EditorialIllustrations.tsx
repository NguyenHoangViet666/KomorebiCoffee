import type { ReactNode } from 'react';

export function TeacupLineArt({ className = 'w-28 h-28' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Rising steam lines */}
      <path
        d="M46 34 C44 26, 50 22, 48 14"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M60 30 C58 21, 64 17, 62 9"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />
      <path
        d="M74 34 C72 26, 78 22, 76 14"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Ceramic handleless yunomi cup */}
      <path
        d="M32 46 H88 L83 88 C82 95 76 99 69 99 H51 C44 99 38 95 37 88 L32 46 Z"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <line x1="35" y1="58" x2="85" y2="58" stroke="currentColor" strokeWidth="0.9" opacity="0.4" />
      {/* Minimal wooden coaster */}
      <line x1="20" y1="104" x2="100" y2="104" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

export function LeafShadowLineArt({ className = 'w-32 h-32' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="70" cy="70" r="54" stroke="currentColor" strokeWidth="1" opacity="0.28" />
      <path
        d="M36 106 C56 82, 76 58, 108 32"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M52 88 C42 72, 48 52, 68 46 C66 64, 62 78, 52 88 Z"
        stroke="currentColor"
        strokeWidth="1.1"
      />
      <path
        d="M72 68 C86 64, 102 68, 108 84 C92 86, 78 80, 72 68 Z"
        stroke="currentColor"
        strokeWidth="1.1"
      />
      <path
        d="M78 58 C74 42, 82 28, 98 24 C96 40, 88 52, 78 58 Z"
        stroke="currentColor"
        strokeWidth="1.1"
      />
    </svg>
  );
}

export function EmptyState({
  title,
  description,
  action,
  illustration = 'cup',
}: {
  title: string;
  description: string;
  action?: ReactNode;
  illustration?: 'cup' | 'leaf';
}) {
  return (
    <div className="border border-line bg-paper py-16 px-6 text-center flex flex-col items-center">
      <div className="text-ink-muted mb-5">
        {illustration === 'leaf' ? (
          <LeafShadowLineArt className="w-24 h-24" />
        ) : (
          <TeacupLineArt className="w-24 h-24" />
        )}
      </div>
      <h3 className="font-display text-2xl text-ink">{title}</h3>
      <p className="mt-2.5 max-w-md text-sm text-ink-muted leading-relaxed">{description}</p>
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="border border-danger/30 bg-surface py-14 px-6 text-center flex flex-col items-center">
      <LeafShadowLineArt className="w-20 h-20 text-danger/60 mb-4" />
      <h3 className="font-display text-2xl text-ink">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-ink-muted leading-relaxed">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
