'use client';

import { useEffect } from 'react';

/**
 * OutboundTracker — fires a GA4 event for every click on an external link.
 * Extracts utm_campaign from the link so CTA clicks can be attributed
 * (acceptance metric: "UTM 导流可统计").
 */
export function OutboundTracker() {
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const a = target?.closest?.('a');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (!/^https?:\/\//i.test(href)) return;
      if (href.includes('1hour.guide')) return; // internal absolute URLs

      const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
      if (typeof gtag !== 'function') return;

      let campaign: string | null = null;
      try {
        campaign = new URL(href, window.location.href).searchParams.get('utm_campaign');
      } catch {}

      gtag('event', 'outbound_click', {
        link_url: href,
        ...(campaign ? { link_campaign: campaign } : {}),
      });
    };

    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  return null;
}
