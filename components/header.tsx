import Link from 'next/link';
import { getSiteConfig, getUIStrings } from '@/lib/content';
import type { Locale } from '@/lib/types';
import { LangSwitcher } from './lang-switcher';
import { MobileNav } from './mobile-nav';
import { SearchDialog } from './search-dialog';

export function Header({ locale }: { locale: Locale }) {
  const site = getSiteConfig();
  const ui = getUIStrings(locale);
  const links = [
    { href: `/${locale}/tutorials/`, label: ui.nav.tutorials },
    { href: `/${locale}/roadmap/`, label: ui.nav.roadmap },
    { href: `/${locale}/alti/`, label: ui.nav.alti },
    { href: `/${locale}/categories/`, label: ui.nav.categories },
    { href: `/${locale}/about/`, label: ui.nav.about },
  ];

  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link href={`/${locale}/`} className="flex min-h-11 shrink-0 items-center gap-2.5">
            <img src="/logo.svg" alt="1 Hour Guide" width={32} height={32} className="h-8 w-8" />
            <span className="hidden text-lg font-bold min-[420px]:inline">{site.title[locale]}</span>
          </Link>

          <nav className="hidden items-center gap-5 text-sm lg:flex" aria-label={locale === 'zh' ? '主导航' : 'Main navigation'}>
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
                {link.href.endsWith('/alti/') && (
                  <span className="inline-flex items-center rounded-md bg-foreground px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-background">
                    NEW
                  </span>
                )}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <SearchDialog
              locale={locale}
              placeholder={locale === 'zh' ? '搜索教程...' : 'Search tutorials...'}
              noResults={ui.list.no_results}
              minLabel={ui.common.min}
            />
            <LangSwitcher currentLocale={locale} />
            <MobileNav items={links} label={locale === 'zh' ? '打开导航菜单' : 'Open navigation menu'} />
          </div>
        </div>
      </div>
    </header>
  );
}
