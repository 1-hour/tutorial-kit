import Fuse from 'fuse.js';

export interface TutorialSearchDocument {
  title: string;
  description: string;
  tags: string[];
  category: string;
}

/** Matches the weighting and tolerance used by the site-wide tutorial search. */
export function createTutorialSearch<T extends TutorialSearchDocument>(items: T[]) {
  return new Fuse(items, {
    keys: [
      { name: 'title', weight: 0.5 },
      { name: 'description', weight: 0.3 },
      { name: 'tags', weight: 0.15 },
      { name: 'category', weight: 0.05 },
    ],
    threshold: 0.4,
    includeScore: true,
  });
}
