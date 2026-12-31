
import { getSiteConfig, getUIStrings } from '@/lib/content';
import type { Locale } from '@/lib/types';

export function Footer({ locale }: { locale: Locale }) {
  const site = getSiteConfig();
  const ui = getUIStrings(locale);

  const zh = locale === 'zh';
  const groups = [
    [ui.footer.learn, [[ui.nav.tutorials, `/${locale}/tutorials/`], [ui.nav.categories, `/${locale}/categories/`], [zh ? '路线图' : 'Roadmap', `/${locale}/roadmap/`]]],
    [zh ? '智能体' : 'Agents', [['Agent JSON', '/agents/index.json'], ['Tutor Skill', '/skills/1hour/SKILL.md']]],
    [zh ? '开源贡献' : 'Contribute', [[zh ? '教程内容' : 'Tutorial content', 'https://github.com/1-hour/content'], [zh ? '站点框架' : 'Framework', 'https://github.com/1-hour/tutorial-kit'], [ui.nav.about, `/${locale}/about/`]]],
  ] as const;

  return (
    <footer className="border-t mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <img src="/logo.svg" alt="" width={32} height={32} className="w-8 h-8" />
              <span className="font-bold">{site.title[locale]}</span>
            </div>
            <p className="text-sm text-muted-foreground">{ui.footer.tagline}</p>
          </div>

          {groups.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2 className="font-semibold mb-2">{title}</h2>
              {links.map(([label, href]) => (
                <a key={href} href={href} className="block py-2 text-sm text-muted-foreground hover:text-foreground hover:underline focus-visible:outline-2">{label}</a>
              ))}
            </nav>
          ))}
        </div>
        <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} {site.title[locale]}. {ui.footer.built_by}{' '}
          {site.author.url ? (
            <a href={site.author.url} className="text-[color:var(--primary)] hover:underline" target="_blank" rel="noopener noreferrer">
              {site.author.name}
            </a>
          ) : (
            site.author.name
          )}
          .
        </div>
      </div>
    </footer>
  );
}
