import Link from 'next/link';
import { getCTAForPage, getRelatedTutorials, getUIStrings } from '@/lib/content';
import type { Locale } from '@/lib/types';

/**
 * End-of-article zone (rendered after the prose body):
 * - 3 same-cluster related tutorials (always)
 * - 1 product CTA card (only for pages mapped in content/cta.yaml)
 */
export function RelatedAndCTA({
  slug,
  locale,
  category,
}: {
  slug: string;
  locale: Locale;
  category: string;
}) {
  const ui = getUIStrings(locale);
  const related = getRelatedTutorials(slug, locale, category, 3);
  const cta = getCTAForPage(slug, locale);

  if (related.length === 0 && !cta) return null;

  return (
    <section className="mt-16 pt-8 border-t">
      {related.length > 0 && (
        <>
          <h2 className="text-xl font-bold mb-4">{ui.tutorial.related}</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {related.map((t) => (
              <Link
                key={t.slug}
                href={`/${locale}/tutorials/${t.slug}/`}
                className="block p-4 rounded-lg border hover:border-[color:var(--primary)] hover:shadow-md transition-all"
              >
                <div className="font-semibold text-sm leading-snug">{t.title}</div>
                <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{t.description}</div>
                <div className="text-xs text-muted-foreground mt-2">{t.duration} {ui.common.min}</div>
              </Link>
            ))}
          </div>
        </>
      )}

      {cta && (
        <a
          href={cta.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block mt-6 p-5 rounded-xl border bg-gradient-to-br from-muted/60 to-background hover:shadow-md transition-shadow"
        >
          {cta.tagline && (
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              {cta.tagline}
            </div>
          )}
          {cta.text && <div className="font-medium text-sm sm:text-base">{cta.text}</div>}
          <div className="text-sm mt-2 text-[color:var(--primary)] font-medium">
            {cta.name} →
          </div>
        </a>
      )}
    </section>
  );
}
