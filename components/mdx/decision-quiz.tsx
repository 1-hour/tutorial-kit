'use client';

import { useState } from 'react';
import type { Locale } from '@/lib/types';

type QuizResult = {
  title: string;
  body: string;
};

type Question = {
  id: string;
  text: string;
  noResult: QuizResult;
};

export type DecisionQuizProps = {
  slug: string;
  locale: Locale;
  title: string;
  questions: Question[];
  readyResult: QuizResult;
  fallback: string;
  headingLevel?: 2 | 3;
};

export function DecisionQuiz({ slug, locale, title, questions, readyResult, fallback, headingLevel = 2 }: DecisionQuizProps) {
  const Title = headingLevel === 3 ? 'h3' : 'h2';
  const ResultTitle = headingLevel === 3 ? 'h4' : 'h3';
  const [answers, setAnswers] = useState<Record<string, 'yes' | 'no'>>({});
  const answeredAll = questions.every((question) => answers[question.id]);
  const firstNo = questions.find((question) => answers[question.id] === 'no');
  const result = answeredAll ? (firstNo?.noResult ?? readyResult) : null;

  return (
    <section className="not-prose my-8 rounded-lg border bg-muted/30 p-5" data-testid={`decision-quiz-${slug}`}>
      <Title className={headingLevel === 3 ? 'mb-2 mt-0 text-xl font-semibold' : 'mb-2 mt-0 text-2xl font-semibold'}>{title}</Title>
      <p className="mb-5 text-sm text-muted-foreground">
        {locale === 'zh' ? '全部答「是」才适合继续；修改答案会即时更新结论。' : 'Answer all three questions; your result updates as you change an answer.'}
      </p>
      <div className="space-y-5">
        {questions.map((question, index) => (
          <fieldset key={question.id} className="m-0 rounded-md border p-4">
            <legend className="px-1 text-sm font-semibold">
              Q{index + 1}. {question.text}
            </legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(['yes', 'no'] as const).map((answer) => (
                <label
                  key={answer}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm hover:bg-muted focus-within:outline-2 focus-within:outline-offset-2"
                >
                  <input
                    type="radio"
                    name={`${slug}-${question.id}`}
                    value={answer}
                    className="h-4 w-4 accent-[color:var(--primary)]"
                    checked={answers[question.id] === answer}
                    onChange={() => setAnswers((current) => ({ ...current, [question.id]: answer }))}
                  />
                  {answer === 'yes' ? (locale === 'zh' ? '是' : 'Yes') : locale === 'zh' ? '否' : 'No'}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div aria-live="polite" className={result ? 'mt-5 rounded-md border-l-4 border-[color:var(--primary)] bg-background p-4' : undefined}>
        {result && (
          <>
            <ResultTitle className="mb-2 mt-0 text-base font-semibold">{result.title}</ResultTitle>
            <p className="m-0 text-sm">{result.body}</p>
          </>
        )}
      </div>
      <p className="mb-0 mt-5 text-xs text-muted-foreground">{fallback}</p>
    </section>
  );
}
