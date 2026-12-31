'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

type Props = { slug: string; locale: string; active: boolean };

const colors = ['#ff6b35', '#f7931e', '#bcf7ce', '#4f46e5', '#ec4899', '#0ea5e9'];

/** A small, dependency-free celebration. It only mounts for a fresh completion. */
export function CompletionConfetti({ slug, locale, active }: Props) {
  const previouslyVerified = useRef(active);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const particles = useMemo(() => Array.from({ length: 64 }, (_, index) => ({
    color: colors[index % colors.length],
    left: `${(index * 37) % 100}%`,
    delay: `${(index % 12) * 35}ms`,
    duration: `${1800 + (index % 7) * 120}ms`,
    rotation: `${(index * 47) % 360}deg`,
    size: `${6 + (index % 4) * 2}px`,
  })), []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (!active || previouslyVerified.current || reducedMotion) {
      previouslyVerified.current = active;
      return;
    }
    previouslyVerified.current = true;
    const key = `1hour-guide:completion-celebrated:v1:${locale}:${slug}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    } catch {
      // Celebration remains best-effort when storage is unavailable.
    }
    // The state change starts the short-lived visual overlay after the external completion event.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 2300);
    return () => window.clearTimeout(timer);
  }, [active, locale, reducedMotion, slug]);

  if (!visible) return null;
  return (
    <div className="completion-confetti" role="status" aria-live="polite">
      <span className="sr-only">{locale === 'zh' ? '恭喜，你已完成课程！' : 'Congratulations, lesson complete!'}</span>
      <div className="completion-confetti__pieces" aria-hidden="true">
        {particles.map((particle, index) => <i key={index} style={{ '--confetti-color': particle.color, '--confetti-left': particle.left, '--confetti-delay': particle.delay, '--confetti-duration': particle.duration, '--confetti-rotation': particle.rotation, '--confetti-size': particle.size } as CSSProperties} />)}
      </div>
      <button type="button" className="completion-confetti__close" onClick={() => setVisible(false)} aria-label={locale === 'zh' ? '关闭庆祝动画' : 'Close celebration'}>×</button>
    </div>
  );
}
