'use client';

const events = ['goal_selected','lesson_skipped','lesson_start','lesson_completed',
  'lesson_step_completed','lesson_outcome_self_verified','lesson_resume','card_requested','share_copied'] as const;
export type LessonEvent = typeof events[number];
export const consentKey = '1hour:local-counts';
export function enableCounts(on: boolean) {
  sessionStorage.removeItem(consentKey);
  for (const event of events) sessionStorage.removeItem(`${consentKey}:${event}`);
  if (on) sessionStorage.setItem(consentKey, 'yes');
}

export function lessonElapsedSeconds(startedAt: number): number {
  return Math.max(0, Math.round((Date.now() - startedAt) / 1000));
}

export function trackLessonEvent(
  event: LessonEvent,
  _ignored?: unknown,
) {
  try {
    if (!events.includes(event) || navigator.doNotTrack === '1' ||
        ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl) ||
        sessionStorage.getItem(consentKey) !== 'yes') return;
    const key = `${consentKey}:${event}`;
    const count = Number(sessionStorage.getItem(key));
    sessionStorage.setItem(key, String(Number.isSafeInteger(count) && count >= 0 ? count + 1 : 1));
  } catch { /* Storage restrictions must not block learning. */ }
}
