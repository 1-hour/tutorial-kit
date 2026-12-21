import type { Metadata } from 'next';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ToastProvider } from '@/components/toast';
import { OutboundTracker } from '@/components/outbound-tracker';
import { getSiteConfig, getLocales, isValidLocale } from '@/lib/content';
import { buildAlternates } from '@/lib/metadata';
import type { Locale } from '@/lib/types';
import { notFound } from 'next/navigation';

export async function generateStaticParams() {
  return getLocales().map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const site = getSiteConfig();
  if (!isValidLocale(locale)) return {};

  const loc = locale as Locale;

  return {
    metadataBase: new URL(site.url),
    title: {
      default: site.title[loc],
      template: `%s — ${site.title[loc]}`,
    },
    description: site.description[loc],
    alternates: {
      // NOTE: canonical is deliberately NOT set here. Next.js metadata inherits,
      // so any canonical set at layout level would be inherited by every child
      // route and point every page to the locale home. Each page.tsx sets its
      // own canonical via `buildAlternates(pathname, locale)`.
      // Only rss type stays here since it's genuinely locale-scoped, not page-scoped.
      types: {
        'application/rss+xml': `/${loc}/rss.xml`,
      },
    },
    openGraph: {
      title: site.title[loc],
      description: site.description[loc],
      url: `${site.url}/${loc}/`,
      siteName: site.title[loc],
      locale: loc === 'zh' ? 'zh_CN' : 'en_US',
      type: 'website',
      images: site.social?.ogImage ? [{ url: site.social.ogImage, width: 1200, height: 630 }] : undefined,
    },
    twitter: {
      card: (site.social?.twitterCard as 'summary_large_image' | 'summary') || 'summary_large_image',
      title: site.title[loc],
      description: site.description[loc],
      creator: site.author.twitter ? `@${site.author.twitter}` : undefined,
      images: site.social?.ogImage ? [site.social.ogImage] : undefined,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }
  const loc = locale as Locale;

  return (
    <ToastProvider>
      <Header locale={loc} />
      <main className="min-h-[calc(100vh-8rem)]">{children}</main>
      <Footer locale={loc} />
      <OutboundTracker />
    </ToastProvider>
  );
}
