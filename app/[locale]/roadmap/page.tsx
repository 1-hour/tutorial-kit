import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LearningPathCard } from '@/components/learning-path-card';
import {
  getRoadmap,
  getUIStrings,
  getAllTutorials,
  getLearningPaths,
  isValidLocale,
  getLocales,
} from '@/lib/content';
import { buildAlternates } from '@/lib/metadata';
import type { Locale, RoadmapLayer } from '@/lib/types';

export async function generateStaticParams() {
  return getLocales().map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const loc = locale as Locale;
  const title = loc === 'zh' ? 'AI 学习路线图' : 'AI Learning Roadmap';
  const description = loc === 'zh'
    ? '从想做成的成果出发，按顺序完成已发布课程；也可以按六层能力地图自由选课。'
    : 'Start with an outcome and follow published lessons in order, or browse freely across six capability layers.';
  return {
    title,
    description,
    alternates: buildAlternates('roadmap', loc),
    openGraph: { title, description },
  };
}

/** Layer color tokens — must be static strings for Tailwind JIT */
const COLOR_MAP: Record<
  string,
  { ring: string; bg: string; text: string; dot: string }
> = {
  violet: {
    ring: 'border-violet-200 dark:border-violet-800',
    bg: 'bg-violet-50 dark:bg-violet-950/40',
    text: 'text-violet-700 dark:text-violet-300',
    dot: 'bg-violet-500',
  },
  blue: {
    ring: 'border-blue-200 dark:border-blue-800',
    bg: 'bg-blue-50 dark:bg-blue-950/40',
    text: 'text-blue-700 dark:text-blue-300',
    dot: 'bg-blue-500',
  },
  pink: {
    ring: 'border-pink-200 dark:border-pink-800',
    bg: 'bg-pink-50 dark:bg-pink-950/40',
    text: 'text-pink-700 dark:text-pink-300',
    dot: 'bg-pink-500',
  },
  green: {
    ring: 'border-green-200 dark:border-green-800',
    bg: 'bg-green-50 dark:bg-green-950/40',
    text: 'text-green-700 dark:text-green-300',
    dot: 'bg-green-500',
  },
  orange: {
    ring: 'border-orange-200 dark:border-orange-800',
    bg: 'bg-orange-50 dark:bg-orange-950/40',
    text: 'text-orange-700 dark:text-orange-300',
    dot: 'bg-orange-500',
  },
  yellow: {
    ring: 'border-yellow-200 dark:border-yellow-800',
    bg: 'bg-yellow-50 dark:bg-yellow-950/40',
    text: 'text-yellow-700 dark:text-yellow-300',
    dot: 'bg-yellow-500',
  },
};

function getColor(color: string) {
  return COLOR_MAP[color] ?? COLOR_MAP.blue;
}

export default async function RoadmapPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const loc = locale as Locale;

  const roadmap = getRoadmap();
  const allTutorials = getAllTutorials(loc);
  const paths = getLearningPaths(loc);
  const bySlug = new Map(allTutorials.map((tutorial) => [tutorial.slug, tutorial]));

  const layers = roadmap.layers.map((layer: RoadmapLayer) => ({
    ...layer,
    items: layer.tutorials
      .map((slug) => bySlug.get(slug))
      .filter((tutorial): tutorial is NonNullable<typeof tutorial> => Boolean(tutorial)),
  }));

  const copy = loc === 'zh'
    ? {
        eyebrow: 'AI 学习路线图',
        title: '从一个成果开始，不必先补完整张知识地图。',
        desc: '选择你想做出的产品、内容或工具，按顺序完成一小时课程。每条路径只包含当前语言已发布的完整课程。',
        statPaths: '条成果路径',
        statLayers: '层能力',
        statTutorials: '篇已发布',
        statFree: '完全免费',
        start: '开始第一条路径',
        browse: '浏览全部教程',
        pathsTitle: '按成果选择路径',
        pathsDesc: '先完成第一课的产物，再继续；不必一次学完整张地图。',
        layersTitle: '按能力浏览',
        layersDesc: '如果你已经知道要补哪项能力，也可以直接从六层地图选课。',
        layerTutorials: '篇教程',
        deepBadge: '深度推荐',
        startHere: '从这里开始',
        empty: '该层暂无已发布教程',
        howtoTitle: '怎么使用路线图？',
        howto: [
          '先选成果路径，用一个小产物验证这门课是否适合你。',
          '不必学完一层再往下走，只学能解决当下问题的课程。',
          '每课结束后自行核验成果，再决定继续、补基础或换方向。',
        ],
      }
    : {
        eyebrow: 'AI Learning Roadmap',
        title: 'Start with an outcome, not an entire knowledge map.',
        desc: 'Choose the product, content, or tool you want to make, then follow one-hour lessons in order. Every path is complete and published in this language.',
        statPaths: 'outcome paths',
        statLayers: 'layers',
        statTutorials: 'published',
        statFree: 'free',
        start: 'Start the first path',
        browse: 'Browse all tutorials',
        pathsTitle: 'Choose a path by outcome',
        pathsDesc: 'Finish the first lesson’s outcome before continuing. You do not need to complete the whole map.',
        layersTitle: 'Browse by capability',
        layersDesc: 'If you already know which capability to build, pick a lesson directly from the six layers.',
        layerTutorials: 'tutorials',
        deepBadge: 'Deep dive',
        startHere: 'Start here',
        empty: 'No published tutorials in this layer yet',
        howtoTitle: 'How to use this roadmap',
        howto: [
          'Pick an outcome path and use one small deliverable to test whether the lesson fits your needs.',
          'You do not need to finish a layer before moving on. Learn what solves your current problem.',
          'Self-verify each lesson outcome, then continue, fill a gap, or change direction.',
        ],
      };

  const firstLesson = paths[0]?.tutorials[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <header className="max-w-3xl">
        <p className="mb-3 text-sm font-medium uppercase tracking-wide text-muted-foreground">
          {copy.eyebrow}
        </p>
        <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{copy.title}</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{copy.desc}</p>
      </header>

      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
        <Stat value={paths.length} label={copy.statPaths} />
        <Stat value={layers.length} label={copy.statLayers} />
        <Stat value={allTutorials.length} label={copy.statTutorials} />
        <div className="text-sm font-medium text-green-600 dark:text-green-400">{copy.statFree}</div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        {firstLesson && (
          <Link
            href={`/${loc}/tutorials/${firstLesson.slug}/`}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90"
          >
            {copy.start}
            <span aria-hidden>→</span>
          </Link>
        )}
        <Link
          href={`/${loc}/tutorials/`}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
        >
          {copy.browse}
        </Link>
      </div>

      <section className="mt-14" aria-labelledby="outcome-paths-title">
        <h2 id="outcome-paths-title" className="text-2xl font-bold">{copy.pathsTitle}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{copy.pathsDesc}</p>
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {paths.map((path) => (
            <LearningPathCard key={path.id} path={path} locale={loc} />
          ))}
        </div>
      </section>

      <section className="mt-16" aria-labelledby="capability-layers-title">
        <h2 id="capability-layers-title" className="text-2xl font-bold">{copy.layersTitle}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{copy.layersDesc}</p>
        <div className="mt-6 space-y-6">
          {layers.map((layer, index) => {
            const color = getColor(layer.color);
            return (
              <section key={layer.id} className="relative" aria-labelledby={`layer-${layer.id}`}>
                {index < layers.length - 1 && (
                  <div className="absolute left-6 top-full h-6 w-px bg-border" aria-hidden />
                )}
                <div className={`rounded-2xl border ${color.ring} ${color.bg} p-5 transition-shadow hover:shadow-sm sm:p-6`}>
                  <div className="flex items-start gap-4">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-background text-2xl shadow-sm" aria-hidden>
                      {layer.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h3 id={`layer-${layer.id}`} className="text-lg font-semibold">{layer.name[loc]}</h3>
                        {layer.emphasis === 'deep' && (
                          <span className={`inline-flex items-center rounded-md ${color.bg} ${color.text} px-1.5 py-0.5 text-[10px] font-bold tracking-wide`}>
                            {copy.deepBadge}
                          </span>
                        )}
                        <span className={`text-xs font-medium ${color.text}`}>
                          {layer.items.length} {copy.layerTutorials}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm text-muted-foreground">{layer.subtitle[loc]}</p>

                      {layer.items.length === 0 ? (
                        <p className="mt-3 text-sm italic text-muted-foreground">{copy.empty}</p>
                      ) : (
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {layer.items.map((tutorial, itemIndex) => (
                            <li key={tutorial.slug}>
                              <Link
                                href={`/${loc}/tutorials/${tutorial.slug}/`}
                                className="group inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border/60 bg-background/80 px-3 py-1.5 text-sm transition-colors hover:border-border hover:bg-background"
                              >
                                {itemIndex === 0 ? (
                                  <span className={`inline-flex items-center gap-1 rounded-md ${color.dot} px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white`}>
                                    <span aria-hidden>★</span>
                                    {copy.startHere}
                                  </span>
                                ) : (
                                  <span className={`size-1.5 rounded-full ${color.dot}`} aria-hidden />
                                )}
                                <span>{tutorial.title}</span>
                                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                  {tutorial.duration}
                                  {getUIStrings(loc).common.min}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </section>

      <section className="mt-14 rounded-2xl border bg-muted/40 p-6 sm:p-8">
        <h2 className="text-lg font-semibold">{copy.howtoTitle}</h2>
        <ol className="mt-4 space-y-2.5">
          {copy.howto.map((line, index) => (
            <li key={line} className="flex gap-3 text-sm text-muted-foreground">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-background text-xs font-semibold text-foreground">
                {index + 1}
              </span>
              <span>{line}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-2xl font-bold tabular-nums">{value}</span>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
