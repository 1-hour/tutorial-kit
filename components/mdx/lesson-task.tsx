import type { Locale } from '@/lib/types';

export type LessonTaskProps = {
  id: string;
  title: string;
  action: string;
  input: string;
  output: string;
  locale: Locale;
  children: React.ReactNode;
};

export function LessonTask({ id, title, action, input, output, locale, children }: LessonTaskProps) {
  const zh = locale === 'zh';
  const anchor = `task-${id}`;
  const labels = zh
    ? { task: '实操任务', action: '这一步', input: '需要输入', output: '应该得到' }
    : { task: 'Hands-on task', action: 'Do this', input: 'You need', output: 'You should get' };

  return (
    <section id={anchor} aria-labelledby={`${anchor}-title`} className="my-12 scroll-mt-24">
      <header className="not-prose mb-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[color:var(--primary)]">
          {labels.task}
        </p>
        <h2 id={`${anchor}-title`} className="m-0 text-2xl font-bold leading-tight tracking-tight">
          {title}
        </h2>
        <dl className="mt-5 grid gap-3 rounded-xl border bg-muted/30 p-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-muted-foreground">{labels.action}</dt>
            <dd className="mt-1 text-sm leading-relaxed">{action}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">{labels.input}</dt>
            <dd className="mt-1 text-sm leading-relaxed">{input}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">{labels.output}</dt>
            <dd className="mt-1 text-sm leading-relaxed">{output}</dd>
          </div>
        </dl>
      </header>
      {children}
    </section>
  );
}
