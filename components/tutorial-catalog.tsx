'use client';

import { useId, useMemo, useState, useSyncExternalStore } from 'react';
import { TutorialCard } from './tutorial-card';
import {
  parseReadSlugs,
  parseSnapshot,
  parseStepProgress,
  READ_STORAGE_KEY,
  stepProgressStorageKey,
  useLearningSnapshot,
} from '@/lib/learning-progress';
import { createTutorialSearch } from '@/lib/tutorial-search';
import type {
  Category,
  Difficulty,
  LearningStatus,
  Locale,
  TutorialSummary,
  UIStrings,
} from '@/lib/types';

const PAGE_SIZE = 9;
const subscribeToHydration = () => () => {};
const getClientHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;
const DIFFICULTIES: Difficulty[] = ['beginner', 'intermediate', 'advanced'];
const LEARNING_STATUSES: LearningStatus[] = ['verified', 'in_progress', 'read', 'not_started'];

export interface TutorialCatalogItem {
  tutorial: TutorialSummary;
  categoryDetails?: Category;
}

interface TutorialCatalogProps {
  items: TutorialCatalogItem[];
  categories: Category[];
  locale: Locale;
  labels: UIStrings['catalog'];
  difficultyLabels: Record<Difficulty, string>;
  minLabel: string;
  initialCategory?: string;
  categoryLocked?: boolean;
}

export function TutorialCatalog({
  items,
  categories,
  locale,
  labels,
  difficultyLabels,
  minLabel,
  initialCategory,
  categoryLocked = false,
}: TutorialCatalogProps) {
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(initialCategory ?? 'all');
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all');
  const [learningStatus, setLearningStatus] = useState<LearningStatus | 'all'>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const id = useId();
  const gridId = `${id}-grid`;

  const keys = useMemo(
    () => [READ_STORAGE_KEY, ...items.map((item) => stepProgressStorageKey(item.tutorial.slug))],
    [items],
  );
  const snapshot = useLearningSnapshot(keys);

  const statusBySlug = useMemo(() => {
    const values = parseSnapshot(snapshot, keys);
    const readSlugs = new Set(parseReadSlugs(values[0]));

    return new Map<string, LearningStatus>(items.map((item, index) => {
      const { slug } = item.tutorial;
      const summary = parseStepProgress(values[index + 1]);
      const status: LearningStatus = summary && summary.done === summary.total
        ? 'verified'
        : summary && summary.done > 0
          ? 'in_progress'
          : readSlugs.has(slug)
            ? 'read'
            : 'not_started';
      return [slug, status];
    }));
  }, [items, keys, snapshot]);

  const searchableItems = useMemo(
    () => items.map((item) => ({
      ...item,
      title: item.tutorial.title,
      description: item.tutorial.description,
      tags: item.tutorial.tags,
      category: item.categoryDetails?.name[locale] ?? item.tutorial.category,
    })),
    [items, locale],
  );

  const filteredItems = useMemo(
    () => searchableItems.filter((item) => (
      (category === 'all' || item.tutorial.category === category)
      && (difficulty === 'all' || item.tutorial.difficulty === difficulty)
      && (learningStatus === 'all' || statusBySlug.get(item.tutorial.slug) === learningStatus)
    )),
    [searchableItems, category, difficulty, learningStatus, statusBySlug],
  );

  const fuse = useMemo(() => createTutorialSearch(filteredItems), [filteredItems]);
  const matchingItems = useMemo(() => {
    const term = query.trim();
    return term ? fuse.search(term).map((result) => result.item) : filteredItems;
  }, [filteredItems, fuse, query]);

  const visibleItems = matchingItems.slice(0, visibleCount);
  const renderedItems = hydrated ? visibleItems : searchableItems;
  const showing = labels.showing
    .replace('{current}', String(visibleItems.length))
    .replace('{total}', String(matchingItems.length));

  const resetFilters = () => {
    setQuery('');
    setCategory(initialCategory ?? 'all');
    setDifficulty('all');
    setLearningStatus('all');
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div>
      <noscript>
        <style>{'.tutorial-catalog-deferred { display: block !important; }'}</style>
      </noscript>

      <div className={hydrated ? 'mb-6' : 'hidden'}>
        <div className="grid gap-4 rounded-xl border bg-muted/20 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor={`${id}-search`} className="mb-1.5 block text-sm font-medium">
              {labels.search_label}
            </label>
            <input
              id={`${id}-search`}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder={labels.search_placeholder}
              aria-controls={gridId}
              className="min-h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[color:var(--primary)]"
            />
          </div>

          <div>
            <label htmlFor={`${id}-category`} className="mb-1.5 block text-sm font-medium">
              {labels.category_label}
            </label>
            <select
              id={`${id}-category`}
              value={category}
              disabled={categoryLocked}
              onChange={(event) => {
                setCategory(event.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              aria-controls={gridId}
              className="min-h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--primary)] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {!categoryLocked && <option value="all">{labels.all_categories}</option>}
              {categories.map((item) => (
                <option key={item.slug} value={item.slug}>{item.name[locale]}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${id}-difficulty`} className="mb-1.5 block text-sm font-medium">
              {labels.difficulty_label}
            </label>
            <select
              id={`${id}-difficulty`}
              value={difficulty}
              onChange={(event) => {
                setDifficulty(event.target.value as Difficulty | 'all');
                setVisibleCount(PAGE_SIZE);
              }}
              aria-controls={gridId}
              className="min-h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--primary)]"
            >
              <option value="all">{labels.all_difficulties}</option>
              {DIFFICULTIES.map((item) => (
                <option key={item} value={item}>{difficultyLabels[item]}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${id}-status`} className="mb-1.5 block text-sm font-medium">
              {labels.status_label}
            </label>
            <select
              id={`${id}-status`}
              value={learningStatus}
              onChange={(event) => {
                setLearningStatus(event.target.value as LearningStatus | 'all');
                setVisibleCount(PAGE_SIZE);
              }}
              aria-controls={gridId}
              aria-describedby={`${id}-status-help`}
              className="min-h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--primary)]"
            >
              <option value="all">{labels.all_statuses}</option>
              {LEARNING_STATUSES.map((status) => (
                <option key={status} value={status}>{labels.status[status]}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p id={`${id}-status-help`} className="text-xs text-muted-foreground">
            {labels.status_help}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-11 rounded-lg border px-3 text-sm font-medium transition-colors hover:bg-muted"
          >
            {labels.reset_filters}
          </button>
        </div>
      </div>

      <div className={hydrated ? 'mb-4 flex items-center justify-between gap-3' : 'hidden'}>
        <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
          {showing}
        </p>
      </div>

      {items.length === 0 ? (
        <p className="text-muted-foreground">{labels.no_results}</p>
      ) : hydrated && matchingItems.length === 0 ? (
        <div className="rounded-xl border border-dashed py-12 text-center">
          <p className="text-muted-foreground">{labels.no_results}</p>
        </div>
      ) : (
        <div id={gridId} className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {renderedItems.map((item, index) => (
            <div
              key={item.tutorial.slug}
              data-catalog-item={item.tutorial.slug}
              className={!hydrated && index >= PAGE_SIZE
                ? 'tutorial-catalog-deferred hidden h-full'
                : 'h-full'}
            >
              <TutorialCard
                tutorial={item.tutorial}
                locale={locale}
                category={item.categoryDetails}
                labels={{
                  minutes: minLabel,
                  difficulty: difficultyLabels[item.tutorial.difficulty],
                  start: labels.start_lesson,
                }}
              />
            </div>
          ))}
        </div>
      )}

      {hydrated && visibleItems.length < matchingItems.length && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            aria-controls={gridId}
            className="min-h-11 rounded-lg border px-5 text-sm font-medium transition-colors hover:bg-muted"
          >
            {labels.load_more}
          </button>
        </div>
      )}
    </div>
  );
}
