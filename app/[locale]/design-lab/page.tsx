import { notFound } from 'next/navigation';
import { LearningPathCard } from '@/components/learning-path-card';
import { TutorialCard } from '@/components/tutorial-card';
import { getAllTutorials, getCategories, getLearningPaths, getUIStrings, isValidLocale } from '@/lib/content';
import type { Locale } from '@/lib/types';

export const metadata = { title: 'Design Lab · 1hour.guide', robots: { index: false } };

export default async function DesignLab({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const loc = locale as Locale;
  const zh = loc === 'zh';
  const paths = getLearningPaths(loc).slice(0, 2);
  const lessons = getAllTutorials(loc);
  const lesson = lessons.find(t => t.slug === paths[0]?.tutorials[0]?.slug) ?? lessons[0];
  if (!lesson) notFound();
  const ui = getUIStrings(loc);
  const heading = 'mb-5 text-2xl font-semibold';
  return (
    <div className="bg-[#faf8f3] text-[#20201e] dark:bg-background dark:text-foreground">
      <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-8 sm:py-20">
        <header className="border-t-4 border-[#4338ca] pt-6">
          <p className="font-mono text-sm tracking-widest">01 / EDITORIAL LEARNING OS</p>
          <h1 className="my-5 font-serif text-5xl leading-tight sm:text-7xl">{zh ? '设计实验室' : 'Design Lab'}</h1>
          <p>{zh ? '从选择成果到验证作品。以下计时与完成状态仅为示例。' : 'From choosing an outcome to checking your work. Timer and completion states are examples only.'}</p>
        </header>
        <section>
          <h2 className={heading}>{zh ? '选择成果' : 'Choose an outcome'}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {paths.map(path => <LearningPathCard key={path.id} path={path} locale={loc} />)}
          </div>
        </section>
        <section>
          <h2 className={heading}>{zh ? '进入课堂' : 'Inside a lesson'}</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <TutorialCard tutorial={lesson} locale={loc} category={getCategories().find(c => c.slug === lesson.category)}
              labels={{ minutes: ui.common.min, difficulty: ui.difficulty[lesson.difficulty], start: ui.catalog.start_lesson }} />
            <div className="min-w-0 rounded-xl border border-stone-300 p-5">
              <label className="flex justify-between" htmlFor="lesson-progress">
                {zh ? '已用时间' : 'Elapsed'} <span className="font-mono text-[#a33f08] dark:text-orange-300">00:00 / {lesson.duration} {ui.common.min}</span>
              </label>
              <progress id="lesson-progress" className="my-4 w-full accent-indigo-700" value={0} max={lesson.duration} />
              <pre tabIndex={0} className="overflow-x-auto rounded-lg bg-[#20201e] p-4 text-sm text-[#faf8f3]"><code>{`console.log(${JSON.stringify(lesson.title)});`}</code></pre>
            </div>
          </div>
        </section>
        <section className="rounded-xl border-l-4 border-indigo-700 bg-indigo-50 p-6 text-indigo-950">
          <h2 className={heading}>{zh ? '✓ 完成示例' : '✓ Completion preview'}</h2>
          <p>{lesson.title}</p>
        </section>
      </div>
    </div>
  );
}
