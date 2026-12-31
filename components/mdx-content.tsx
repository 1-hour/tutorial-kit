import { MDXRemote, type MDXRemoteProps } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import { TimeBlock, Checkpoint, Answer } from '@/components/mdx/checkpoint';
import { LessonTask, type LessonTaskProps } from '@/components/mdx/lesson-task';
import { NextStep } from '@/components/mdx/next-step';
import { CopyBlock, DecisionQuiz, StepChecklist } from '@/components/mdx/lazy-interactive';
import type { CopyBlockProps } from '@/components/mdx/copy-block';
import type { DecisionQuizProps } from '@/components/mdx/decision-quiz';
import { SelfTestCard } from '@/components/mdx/self-test-card';
import type { StepChecklistProps } from '@/components/mdx/step-checklist';
import { getUIStrings } from '@/lib/content';
import { getLessonStructure } from '@/lib/lesson-structure';
import type { Locale } from '@/lib/types';

const INTERACTIVE_PILOTS = new Set(['xiaohongshu-personal-selling', 'claude-code-basics', 'ai-coding-maintain-project']);

/** Render MDX with localized components while keeping the article server-rendered. */
export function MDXContent({ source, locale, slug }: { source: string; locale: Locale; slug: string }) {
  const ui = getUIStrings(locale);
  const lessonStructure = INTERACTIVE_PILOTS.has(slug) ? getLessonStructure(source) : null;
  const components: MDXRemoteProps['components'] = {
    TimeBlock: function LocalizedTimeBlock(props: React.ComponentProps<typeof TimeBlock>) {
      return <TimeBlock {...props} minuteLabel={ui.common.min} />;
    },
    Checkpoint: function LocalizedCheckpoint(props: React.ComponentProps<typeof Checkpoint>) {
      return <Checkpoint {...props} label={ui.tutorial.checkpoint} />;
    },
    Answer: function LocalizedAnswer(props: React.ComponentProps<typeof Answer>) {
      return <Answer {...props} label={ui.tutorial.show_answer} />;
    },
    NextStep: function LocalizedNextStep(props: { slug: string }) {
      return <NextStep slug={props.slug} locale={locale} />;
    },
  };

  if (INTERACTIVE_PILOTS.has(slug)) {
    Object.assign(components, {
      StepChecklist: function PilotStepChecklist(props: Omit<StepChecklistProps, 'slug' | 'locale'>) {
        // next-mdx-remote 6 may omit array-valued JSX props during the RSC bridge;
        // the authored checklist follows LessonTask order, so recover it from the
        // already parsed lesson structure instead of rendering a broken page.
        const items = Array.isArray(props.items) && props.items.length > 0
          ? props.items
          : (lessonStructure?.tasks ?? []).map((task) => ({ id: task.id, label: task.title }));
        return <StepChecklist {...props} items={items} slug={slug} locale={locale} />;
      },
      CopyBlock: function PilotCopyBlock(props: Omit<CopyBlockProps, 'slug' | 'locale'>) {
        return <CopyBlock {...props} slug={slug} locale={locale} />;
      },
      LessonTask: function PilotLessonTask(props: Omit<LessonTaskProps, 'locale' | 'lessonSlug' | 'tasks' | 'taskIndex'>) {
        const taskIndex = lessonStructure?.tasks.findIndex((task) => task.id === props.id) ?? -1;
        return (
          <LessonTask
            {...props}
            locale={locale}
            lessonSlug={slug}
            tasks={lessonStructure?.tasks}
            taskIndex={taskIndex >= 0 ? taskIndex : undefined}
          />
        );
      },
      SelfTestCard,
    });
  }

  if (slug === 'xiaohongshu-personal-selling') {
    Object.assign(components, {
      DecisionQuiz: function PilotDecisionQuiz(props: Omit<DecisionQuizProps, 'slug' | 'locale'>) {
        return <DecisionQuiz {...props} slug={slug} locale={locale} />;
      },
    });
  }

  return (
    <MDXRemote
      source={source}
      components={components}
      options={{
        // Local course content uses expression props such as checklist items.
        blockJS: false,
        blockDangerousJS: true,
        mdxOptions: {
          remarkPlugins: [remarkGfm],
          rehypePlugins: [
            rehypeSlug,
            [rehypeAutolinkHeadings, { behavior: 'wrap' }],
          ],
        },
      }}
    />
  );
}
