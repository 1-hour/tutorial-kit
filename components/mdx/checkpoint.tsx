export function TimeBlock({
  start,
  end,
  title,
  minuteLabel = 'min',
}: {
  start: number | string;
  end: number | string;
  title: string;
  minuteLabel?: string;
}) {
  return (
    <div className="my-2 flex items-center gap-3 rounded-lg bg-muted px-4 py-2">
      <div className="flex min-w-[90px] items-center gap-1 font-mono text-sm font-semibold text-[color:var(--primary)]">
        <span>{start}</span>
        <span className="text-muted-foreground">–</span>
        <span>{end}</span>
        <span className="ml-1 text-xs text-muted-foreground">{minuteLabel}</span>
      </div>
      <div className="min-w-0 flex-1 text-sm">{title}</div>
    </div>
  );
}

export function Checkpoint({ children, label = 'Checkpoint' }: { children: React.ReactNode; label?: string }) {
  return (
    <div className="not-prose my-6 rounded-lg border-l-4 border-blue-500 bg-blue-50 p-5 dark:bg-blue-950/30">
      <div className="mb-2 flex items-center gap-2 text-blue-900 dark:text-blue-200">
        <span className="text-lg" aria-hidden="true">✅</span>
        <h4 className="m-0 font-semibold">{label}</h4>
      </div>
      <div className="prose prose-sm dark:prose-invert max-w-none text-sm text-blue-900 dark:text-blue-100">
        {children}
      </div>
    </div>
  );
}

export function Answer({ children, label = 'Show answer' }: { children: React.ReactNode; label?: string }) {
  return (
    <details className="mt-3">
      <summary className="flex min-h-11 cursor-pointer items-center rounded-md text-sm font-medium text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-blue-300">
        {label}
      </summary>
      <div className="mt-2 border-t border-blue-200 pt-2 dark:border-blue-800">
        {children}
      </div>
    </details>
  );
}
