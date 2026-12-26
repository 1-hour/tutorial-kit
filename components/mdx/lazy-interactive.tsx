'use client';

import dynamic from 'next/dynamic';

// Client-side bridge: Next.js code-splits these imports while preserving SSR HTML.
export const StepChecklist = dynamic(() => import('./step-checklist').then((module) => module.StepChecklist));
export const CopyBlock = dynamic(() => import('./copy-block').then((module) => module.CopyBlock));
export const DecisionQuiz = dynamic(() => import('./decision-quiz').then((module) => module.DecisionQuiz));
export const LessonTaskControls = dynamic(() => import('./lesson-task-controls').then((module) => module.LessonTaskControls));
export const LessonStepNavigation = dynamic(() => import('./lesson-step-navigation').then((module) => module.LessonStepNavigation));
