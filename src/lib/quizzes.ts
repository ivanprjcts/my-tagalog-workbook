import { A1_COURSE } from '@/content/a1';
import type { Exercise, Lesson, Unit } from '@/content/schema';
import { shuffleWithSeed } from '@/lib/exercises/shuffle';
import { getLessonProgress } from '@/lib/progress/selectors';
import type { ProgressState } from '@/lib/progress/types';

export type QuizScope = 'lesson' | 'unit' | 'exam';

export interface QuizQuestionRef {
  lessonId: string;
  questionId: string;
}

export interface QuizQuestion {
  exercise: Exercise;
  lessonId: string;
  lessonTitle: string;
  lessonSlug: string;
  lessonOrder: number;
  unitId: string;
  unitTitle: string;
  reviewHref: string;
  reviewLabel: string;
}

export interface QuizDefinition {
  id: string;
  title: string;
  scope: QuizScope;
  unitId?: string;
  lessonIds: string[];
  questionRefs: QuizQuestionRef[];
  passScore: number;
  timeLimitMinutes?: number;
  maxAttempts?: number;
}

export interface QuizUnlockState {
  unlocked: boolean;
  completed: number;
  total: number;
  lessonIds: string[];
}

export const QUIZ_QUESTIONS_PER_LESSON = 3;

const UNIT_QUIZ_SEED = 'unit-quiz-v1';

function findUnit(unitId: string): Unit | undefined {
  return A1_COURSE.units.find((unit) => unit.id === unitId);
}

/**
 * Build a deterministic unit quiz from the lesson checks.
 *
 * The seed controls both which questions are selected and their final order.
 * A fixed seed keeps the static build, server render and client hydration in
 * agreement; passing a different seed produces a different quiz for tests or a
 * future “new attempt” mode.
 */
export function buildUnitQuizDefinition(
  unitId: string,
  seed = `${UNIT_QUIZ_SEED}:${unitId}`,
): QuizDefinition | null {
  const unit = findUnit(unitId);
  if (!unit) return null;

  const questionRefs = unit.lessons.flatMap((lesson) => {
    const selected = shuffleWithSeed(lesson.check.questions, `${seed}:${lesson.id}`).slice(
      0,
      QUIZ_QUESTIONS_PER_LESSON,
    );
    return selected.map((question) => ({ lessonId: lesson.id, questionId: question.id }));
  });

  return {
    id: `${unit.id}-quiz`,
    title: `${unit.title} — unit quiz`,
    scope: 'unit',
    unitId: unit.id,
    lessonIds: unit.lessons.map((lesson) => lesson.id),
    questionRefs: shuffleWithSeed(questionRefs, `${seed}:order`),
    passScore: 80,
    // A1 has no punitive timer or attempt limit. The fields stay optional so a
    // future exam mode can set them without changing the quiz model.
    timeLimitMinutes: undefined,
    maxAttempts: undefined,
  };
}

/**
 * Resolve question references into the exercises and lesson metadata needed by
 * the quiz runner and the review screen.
 */
export function resolveQuizQuestions(definition: QuizDefinition): QuizQuestion[] {
  const unit = definition.unitId ? findUnit(definition.unitId) : undefined;
  if (!unit) return [];

  const questions: QuizQuestion[] = [];
  for (const ref of definition.questionRefs) {
    const lesson = unit.lessons.find((item) => item.id === ref.lessonId);
    if (!lesson) continue;
    const exercise = lesson.check.questions.find((question) => question.id === ref.questionId);
    if (!exercise) continue;

    questions.push({
      exercise,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      lessonSlug: lesson.slug,
      lessonOrder: lesson.order,
      unitId: unit.id,
      unitTitle: unit.title,
      reviewHref: `/units/${unit.id}/lessons/${lesson.slug}`,
      reviewLabel: `Lesson ${lesson.order}: ${lesson.title}`,
    });
  }

  return questions;
}

/**
 * Unit and exam quizzes unlock only after every lesson in scope is complete.
 * Lesson checks stay available, because they are what completes a lesson.
 */
export function getQuizUnlockState(definition: QuizDefinition, progress: ProgressState): QuizUnlockState {
  const lessonIds =
    definition.scope === 'exam'
      ? A1_COURSE.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.id))
      : definition.lessonIds;

  const completed = lessonIds.filter((lessonId) => getLessonProgress(progress, lessonId).status === 'completed').length;

  return {
    unlocked: definition.scope === 'lesson' || completed === lessonIds.length,
    completed,
    total: lessonIds.length,
    lessonIds,
  };
}

export function getUnitQuizDefinition(unitId: string): QuizDefinition | null {
  return buildUnitQuizDefinition(unitId);
}

export function getLessonReviewHref(lesson: Lesson): string {
  return `/units/${lesson.unitId}/lessons/${lesson.slug}`;
}
