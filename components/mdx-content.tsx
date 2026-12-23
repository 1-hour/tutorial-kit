import { MDXRemote, type MDXRemoteProps } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import { TimeBlock, Checkpoint, Answer } from '@/components/mdx/checkpoint';
import { NextStep } from '@/components/mdx/next-step';
import { CopyBlock, DecisionQuiz, StepChecklist } from '@/components/mdx/lazy-interactive';
import type { CopyBlockProps } from '@/components/mdx/copy-block';
import type { DecisionQuizProps } from '@/components/mdx/decision-quiz';
import { SelfTestCard } from '@/components/mdx/self-test-card';
import type { StepChecklistProps } from '@/components/mdx/step-checklist';
import type { Locale } from '@/lib/types';

const INTERACTIVE_PILOTS = new Set(['xiaohongshu-personal-selling', 'claude-code-basics']);

/**
 * Render MDX content with custom components.
 * We inject `locale` into NextStep via a closure so MDX authors don't need to pass it.
 */
export function MDXContent({ source, locale, slug }: { source: string; locale: Locale; slug: string }) {
  const components: MDXRemoteProps['components'] = {
    TimeBlock,
    Checkpoint,
    Answer,
    NextStep: function LocalizedNextStep(props: { slug: string }) {
      return <NextStep slug={props.slug} locale={locale} />;
    },
  };

  if (INTERACTIVE_PILOTS.has(slug)) {
    Object.assign(components, {
      StepChecklist: function PilotStepChecklist(props: Omit<StepChecklistProps, 'slug' | 'locale'>) {
        return <StepChecklist {...props} slug={slug} locale={locale} />;
      },
      CopyBlock: function PilotCopyBlock(props: Omit<CopyBlockProps, 'slug' | 'locale'>) {
        return <CopyBlock {...props} slug={slug} locale={locale} />;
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
