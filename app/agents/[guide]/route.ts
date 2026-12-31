import { getAllTutorials, getLocales, getSiteConfig, getTutorial } from '@/lib/content';

export const dynamic = 'force-static';

function catalog() {
  const base = getSiteConfig().url.replace(/\/$/, '');
  return getLocales().flatMap(locale => getAllTutorials(locale)
    .filter(t => t.hasChallenge || /^(claude-code-basics|codex-cli(?:-basics)?)$/.test(t.slug))
    .map(({ slug, title, description, duration, difficulty, tags }) => ({
      slug, locale, title, description, duration, difficulty, tags,
      source: `${base}/${locale}/tutorials/${slug}/`,
      guide: `${base}/agents/${slug}.${locale}.json`,
      skill: `${base}/skills/1hour/SKILL.md`,
    })));
}

export function generateStaticParams() {
  return [{ guide: 'index.json' }, ...catalog().map(t => ({ guide: `${t.slug}.${t.locale}.json` }))];
}

export async function GET(_: Request, context: { params: Promise<{ guide: string }> }) {
  const { guide } = await context.params;
  const lessons = catalog();
  if (guide === 'index.json') return Response.json({ version: 1, lessons });
  const lesson = lessons.find(t => t.guide.endsWith(`/${guide}`));
  const tutorial = lesson && getTutorial(lesson.slug, lesson.locale);
  if (!tutorial) return new Response(null, { status: 404 });
  return Response.json({ version: 1, ...lesson, format: 'mdx', challenge: tutorial.frontmatter.challenge, content: tutorial.content });
}
