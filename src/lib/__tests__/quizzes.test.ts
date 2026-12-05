import { describe, expect, it } from 'vitest';
import { A1_COURSE } from '@/content/a1';
import { buildUnitQuizDefinition, getQuizUnlockState, resolveQuizQuestions, type QuizDefinition } from '../quizzes';
import { createDefaultProgress } from '../progress/storage';
import type { LessonProgress } from '../progress/types';

function completeLessons(lessonIds: string[]) {
  const state = createDefaultProgress(0);
  for (const lessonId of lessonIds) {
    const progress: LessonProgress = {
      lessonId,
      status: 'completed',
      timeSpentMs: 0,
      attempts: 1,
      bestScore: 100,
      lastScore: 100,
      updatedAt: 1,
    };
    state.lessons[lessonId] = progress;
  }
  return state;
}

describe('unit quiz assembly', () => {
  it('builds a deterministic 18-question quiz from the lesson checks', () => {
    const first = buildUnitQuizDefinition('unit-1');
    const second = buildUnitQuizDefinition('unit-1');

    expect(first).not.toBeNull();
    expect(first?.questionRefs).toHaveLength(18);
    expect(first?.lessonIds).toHaveLength(6);
    expect(first?.passScore).toBe(80);
    expect(first?.timeLimitMinutes).toBeUndefined();
    expect(first?.maxAttempts).toBeUndefined();
    expect(second?.questionRefs).toEqual(first?.questionRefs);
  });

  it('uses the seed to produce a different selection', () => {
    const first = buildUnitQuizDefinition('unit-1', 'seed-one');
    const second = buildUnitQuizDefinition('unit-1', 'seed-two');

    expect(first?.questionRefs).not.toEqual(second?.questionRefs);
  });

  it('resolves every ref to an exercise and a lesson review link', () => {
    const definition = buildUnitQuizDefinition('unit-1');
    expect(definition).not.toBeNull();

    const questions = resolveQuizQuestions(definition!);
    expect(questions).toHaveLength(definition!.questionRefs.length);

    for (const question of questions) {
      expect(question.exercise).toBeTruthy();
      expect(question.lessonId).toBeTruthy();
      expect(question.reviewHref).toBe(`/units/unit-1/lessons/${question.lessonSlug}`);
      expect(question.reviewLabel).toContain(question.lessonTitle);
    }
  });

  it('locks the unit quiz until every lesson is complete', () => {
    const definition = buildUnitQuizDefinition('unit-1')!;
    const empty = createDefaultProgress(0);
    expect(getQuizUnlockState(definition, empty)).toMatchObject({
      unlocked: false,
      completed: 0,
      total: 6,
    });

    const complete = completeLessons(definition.lessonIds);
    expect(getQuizUnlockState(definition, complete)).toMatchObject({
      unlocked: true,
      completed: 6,
      total: 6,
    });
  });

  it('locks an exam until every course lesson is complete', () => {
    const allLessonIds = A1_COURSE.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.id));
    const exam: QuizDefinition = {
      id: 'a1-exam',
      title: 'A1 exam',
      scope: 'exam',
      lessonIds: [],
      questionRefs: [],
      passScore: 80,
    };

    expect(getQuizUnlockState(exam, createDefaultProgress(0)).unlocked).toBe(false);
    expect(getQuizUnlockState(exam, completeLessons(allLessonIds)).unlocked).toBe(true);
  });
});
