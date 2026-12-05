import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getUnit } from '@/content/a1';
import type { ExerciseTag, McqExercise } from '@/content/schema';
import type { QuizDefinition, QuizQuestion } from '@/lib/quizzes';
import { buildUnitQuizDefinition, resolveQuizQuestions } from '@/lib/quizzes';
import { progressStore } from '@/lib/progress/store';
import { UnitQuiz } from '../UnitQuiz';

const unitOneLessons = getUnit('unit-1')!.lessons.map((lesson) => ({
  id: lesson.id,
  title: lesson.title,
  slug: lesson.slug,
  order: lesson.order,
}));

function mcq(id: string, prompt: string, correctOptionId: string, tags: ExerciseTag[]): McqExercise {
  return {
    id,
    type: 'mcq',
    prompt,
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: 'B' },
    ],
    correctOptionId,
    explanation: `${prompt} explanation.`,
    tags,
  };
}

describe('UnitQuiz', () => {
  beforeEach(() => {
    progressStore.reset();
  });

  it('locks the quiz until every lesson is complete', () => {
    const definition = buildUnitQuizDefinition('unit-1')!;
    const questions = resolveQuizQuestions(definition);

    render(<UnitQuiz definition={definition} questions={questions} lessons={unitOneLessons} />);

    expect(screen.getByText('Unit quiz locked')).toBeInTheDocument();
    expect(screen.getByText('0/6')).toBeInTheDocument();
    expect(screen.getByText(/Complete all 6 lessons/)).toBeInTheDocument();
    expect(screen.getByText(/Sounds and spelling/)).toBeInTheDocument();
  });

  it('saves the quiz score and tag breakdown after completion', async () => {
    const user = userEvent.setup();
    const definition: QuizDefinition = {
      id: 'test-quiz',
      title: 'Test quiz',
      scope: 'unit',
      unitId: 'unit-1',
      lessonIds: [],
      questionRefs: [],
      passScore: 80,
    };
    const questions: QuizQuestion[] = [
      {
        exercise: mcq('q1', 'Grammar question', 'a', ['grammar']),
        lessonId: 'l1',
        lessonTitle: 'Lesson 1',
        lessonSlug: 'l1',
        lessonOrder: 1,
        unitId: 'unit-1',
        unitTitle: 'Unit 1',
        reviewHref: '/units/unit-1/lessons/l1#lesson-check',
        reviewLabel: 'Lesson 1',
      },
      {
        exercise: mcq('q2', 'Vocabulary question', 'a', ['vocabulary']),
        lessonId: 'l1',
        lessonTitle: 'Lesson 1',
        lessonSlug: 'l1',
        lessonOrder: 1,
        unitId: 'unit-1',
        unitTitle: 'Unit 1',
        reviewHref: '/units/unit-1/lessons/l1#lesson-check',
        reviewLabel: 'Lesson 1',
      },
    ];

    render(
      <UnitQuiz
        definition={definition}
        questions={questions}
        lessons={[]}
      />,
    );

    await user.click(screen.getByLabelText('A'));
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    await user.click(screen.getByRole('button', { name: 'Next question' }));
    await user.click(screen.getByLabelText('A'));
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    await user.click(screen.getByRole('button', { name: 'Finish' }));

    expect(screen.getByText('Skill breakdown')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /100%/ })).toBeInTheDocument();
    expect(screen.getByText('Best: 100%')).toBeInTheDocument();
    expect(screen.getByText('1 attempt')).toBeInTheDocument();

    const saved = progressStore.getSnapshot().quizzes['test-quiz'];
    expect(saved?.attempts).toBe(1);
    expect(saved?.bestScore).toBe(100);
    expect(saved?.lastPassed).toBe(true);
    expect(saved?.history[0].tagBreakdown.grammar).toEqual({ correct: 1, total: 1 });
    expect(saved?.history[0].tagBreakdown.vocabulary).toEqual({ correct: 1, total: 1 });
  });
});
