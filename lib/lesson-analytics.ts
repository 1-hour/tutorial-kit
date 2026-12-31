'use client';

export type LessonEvent =
  | 'lesson_start'
  | 'lesson_completed'
  | 'lesson_step_completed'
  | 'lesson_outcome_self_verified'
  | 'lesson_resume';

export function lessonElapsedSeconds(startedAt: number): number {
  return Math.max(0, Math.round((Date.now() - startedAt) / 1000));
}

export function trackLessonEvent(
  event: LessonEvent,
  params: {
    tutorial_slug: string;
    locale: string;
    step_id?: string;
    elapsed_seconds?: number;
  },
) {
  try {
    const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
    if (typeof gtag === 'function') gtag('event', event, params);
  } catch {
    // Analytics must never block a learner's local progress.
  }
}
