/**
 * Type definitions for tutorial-kit
 */

export type Locale = 'en' | 'zh';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export type LearningStatus = 'verified' | 'in_progress' | 'read' | 'not_started';

export type TranslationStatus = 'published' | 'draft' | 'missing';

/**
 * Site-wide configuration (site.yaml)
 */
export interface SiteConfig {
  defaultLocale: Locale;
  locales: Locale[];
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  domain: string;
  url: string;
  author: {
    name: string;
    url?: string;
    email?: string;
    twitter?: string;
    github?: string;
  };
  theme?: {
    primary?: string;
    primaryGradientEnd?: string;
  };
  analytics?: {
    plausible?: {
      domain: string;
      src?: string;
    };
    googleAnalytics?: {
      id: string;
    };
    counterscale?: {
      siteId: string;
      dashboardUrl: string;
      password?: string;
    };
  };
  social?: {
    ogImage?: string;
    twitterCard?: string;
  };
}

/**
 * Category definition (categories.yaml)
 */
export interface Category {
  slug: string;
  name: Record<Locale, string>;
  icon: string;
  color: string;
  description?: Record<Locale, string>;
}

/**
 * Tutorial metadata (meta.yaml)
 */
export interface TutorialMeta {
  slug: string;
  category: string;
  difficulty: Difficulty;
  duration: number;
  tags: string[];
  date: string;
  /** Optional last-updated date (YYYY-MM-DD). Shown when != date; feeds sitemap lastmod + JSON-LD dateModified. */
  updated?: string;
  published: boolean;
  cover?: string;
  author?: string;
  translations: Record<Locale, { status: TranslationStatus }>;
}

/**
 * Tutorial frontmatter (per-language)
 */
export interface Challenge {
  localTest?: { command: string; source: string };
  version: number;
  title: string;
  prompt: string;
  checks: string[];
}

export interface TutorialFrontmatter {
  challenge?: Challenge;
  title: string;
  description: string;
  translator?: string;
}

/**
 * Full tutorial (meta + frontmatter + content)
 */
export interface Tutorial {
  meta: TutorialMeta;
  locale: Locale;
  frontmatter: TutorialFrontmatter;
  content: string;
  readingTime: number;
  /** Available locales (where translations are published) */
  availableLocales: Locale[];
}

/**
 * Tutorial summary (for listing pages, no full content)
 */
export interface TutorialSummary {
  hasChallenge?: boolean;
        report?: { version: number | string; total: number };
  slug: string;
  category: string;
  difficulty: Difficulty;
  duration: number;
  tags: string[];
  date: string;
  cover?: string;
  title: string;
  description: string;
  locale: Locale;
  availableLocales: Locale[];
}

/**
 * UI strings (i18n/<locale>.yaml)
 */
export interface UIStrings {
  nav: {
    tutorials: string;
    categories: string;
    roadmap: string;
    alti: string;
    about: string;
  };
  home: {
    hero_title_prefix: string;
    hero_title_highlight: string;
    hero_title_suffix: string;
    hero_description: string;
    cta_browse: string;
    cta_start: string;
    why_title: string;
    why_description: string;
    popular_title: string;
    stats: {
      tutorials: string;
      per_tutorial: string;
      categories: string;
      free: string;
    };
    classroom: {
      eyebrow: string;
      title: string;
      description: string;
      lesson_position: string;
      timeline: string;
      task: string;
      action: string;
      input: string;
      output: string;
      verification_label: string;
      verification_description: string;
      cta: string;
    };
  };
  features: Record<string, { title: string; description: string }>;
  tutorial: {
    time_breakdown: string;
    prerequisites: string;
    what_youll_build: string;
    next_steps: string;
    resources: string;
    checkpoint: string;
    bonus: string;
    show_answer: string;
    on_this_page: string;
    back_to_list: string;
    reading_time: string;
    not_translated_title: string;
    not_translated_description: string;
    view_in_english: string;
    by: string;
    updated: string;
    related: string;
  };
  list: {
    title: string;
    filter_category: string;
    filter_difficulty: string;
    filter_duration: string;
    no_results: string;
  };
  catalog: {
    search_label: string;
    search_placeholder: string;
    category_label: string;
    difficulty_label: string;
    status_label: string;
    status_help: string;
    all_categories: string;
    all_difficulties: string;
    all_statuses: string;
    status: Record<LearningStatus, string>;
    showing: string;
    load_more: string;
    no_results: string;
    reset_filters: string;
    start_lesson: string;
  };
  difficulty: Record<Difficulty, string>;
  footer: {
    learn: string;
    community: string;
    tagline: string;
    built_by: string;
  };
  common: {
    min: string;
  };
}

/**
 * Roadmap layer (roadmap.yaml)
 */
export interface RoadmapLayer {
  id: string;
  icon: string;
  color: string;
  name: Record<Locale, string>;
  subtitle: Record<Locale, string>;
  categories: string[];
  tutorials: string[];
  /** Positioning emphasis: deep (技术深度主打), core (核心), side (辅助/可选) */
  emphasis?: 'deep' | 'core' | 'side';
}

export interface RoadmapPath {
  id: string;
  outcome: Record<Locale, string>;
  description: Record<Locale, string>;
  tutorials: string[];
}

export interface ResolvedLearningPath {
  id: string;
  outcome: string;
  description: string;
  tutorials: TutorialSummary[];
  totalDuration: number;
}

export interface Roadmap {
  paths?: RoadmapPath[];
  layers: RoadmapLayer[];
}

/**
 * ALTI (AI Learning Personality Test)
 */
export type ALTIDim = 'EI' | 'SN' | 'TF' | 'JP';

export interface ALTIQuestion {
  id: number;
  dim: ALTIDim;
  text: Record<Locale, string>;
  options: Array<{
    weight: number; // +1 偏左字母 (E/S/T/J), -1 偏右 (I/N/F/P)
    text: Record<Locale, string>;
  }>;
}

export interface ALTIResult {
  layer: string; // 对应 roadmap layer id
  title: Record<Locale, string>;
  desc: Record<Locale, string>;
}

export interface ALTIData {
  questions: ALTIQuestion[];
  results: Record<string, ALTIResult>;
}
