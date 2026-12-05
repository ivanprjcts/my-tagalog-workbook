import { beforeEach, describe, expect, it } from 'vitest';
import { progressStore } from '../store';
import { getQuizProgress } from '../selectors';

function attempt(score: number, passed = score >= 80) {
  return {
    score,
    passed,
    totalQuestions: 10,
    correctAnswers: Math.round(score / 10),
    tagBreakdown: {
      grammar: { correct: Math.round(score / 20), total: 5 },
      vocabulary: { correct: Math.round(score / 20), total: 5 },
    },
  };
}

describe('quiz progress', () => {
  beforeEach(() => {
    progressStore.reset();
  });

  it('records attempts while preserving the best score and latest result', () => {
    progressStore.recordQuizScore('unit-1-quiz', attempt(60));
    progressStore.recordQuizScore('unit-1-quiz', attempt(90));
    progressStore.recordQuizScore('unit-1-quiz', attempt(70));

    const progress = getQuizProgress(progressStore.getSnapshot(), 'unit-1-quiz');
    expect(progress?.attempts).toBe(3);
    expect(progress?.bestScore).toBe(90);
    expect(progress?.lastScore).toBe(70);
    expect(progress?.lastPassed).toBe(false);
    expect(progress?.history).toHaveLength(3);
    expect(progress?.history[1].passed).toBe(true);
    expect(progress?.history[1].tagBreakdown.grammar.total).toBe(5);
  });

  it('caps the attempt history without losing the best score', () => {
    for (let index = 0; index < 25; index += 1) {
      progressStore.recordQuizScore('unit-1-quiz', attempt(40 + index));
    }

    const progress = getQuizProgress(progressStore.getSnapshot(), 'unit-1-quiz');
    expect(progress?.attempts).toBe(25);
    expect(progress?.history).toHaveLength(20);
    expect(progress?.bestScore).toBe(64);
  });
});
