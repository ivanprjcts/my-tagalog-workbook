'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { QuizDefinition, QuizQuestion } from '@/lib/quizzes';
import { useProgress } from '@/lib/progress/useProgress';
import type { QuizTagScore } from '@/lib/progress/types';
import { Badge } from '@/components/ui/Badge';
import { buttonStyles } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ExerciseRunner, type ExerciseSummary } from './ExerciseRunner';

export interface QuizLessonSummary {
  id: string;
  title: string;
  slug: string;
  order: number;
}

function buildTagBreakdown(summary: ExerciseSummary): Record<string, QuizTagScore> {
  const counts: Record<string, QuizTagScore> = {};
  for (const item of summary.results) {
    for (const tag of item.exercise.tags ?? ['review']) {
      const current = counts[tag] ?? { correct: 0, total: 0 };
      current.total += 1;
      if (item.grade.correct) current.correct += 1;
      counts[tag] = current;
    }
  }
  return counts;
}

export function UnitQuiz({
  definition,
  questions,
  lessons,
}: {
  definition: QuizDefinition;
  questions: QuizQuestion[];
  lessons: QuizLessonSummary[];
}) {
  const { progress, getLessonProgress, recordQuizScore } = useProgress();
  const [summary, setSummary] = useState<ExerciseSummary | null>(null);
  const completed = lessons.filter((lesson) => getLessonProgress(lesson.id).status === 'completed').length;
  const unlocked = completed === lessons.length;
  const quizProgress = progress.quizzes[definition.id];

  const handleFinish = (result: ExerciseSummary) => {
    setSummary(result);
    recordQuizScore(definition.id, {
      score: result.score,
      passed: result.passed,
      totalQuestions: result.total,
      correctAnswers: result.correct,
      tagBreakdown: buildTagBreakdown(result),
    });
  };

  if (!unlocked) {
    return (
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-ink">Unit quiz locked</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Complete all {lessons.length} lessons in this unit to unlock the quiz. You have completed {completed} so
              far.
            </p>
          </div>
          <Badge tone="neutral">
            {completed}/{lessons.length}
          </Badge>
        </div>
        <ProgressBar
          className="mt-4"
          value={lessons.length > 0 ? Math.round((completed / lessons.length) * 100) : 0}
          label={`${completed} of ${lessons.length} lessons complete`}
        />
        <div className="mt-5 space-y-2">
          {lessons.map((lesson) => {
            const lessonProgress = getLessonProgress(lesson.id);
            const complete = lessonProgress.status === 'completed';
            return (
              <Link
                key={lesson.id}
                href={`/units/${definition.unitId}/lessons/${lesson.slug}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper px-4 py-3 text-sm hover:border-accent/60"
              >
                <span className="font-semibold text-ink">
                  {lesson.order}. {lesson.title}
                </span>
                <Badge tone={complete ? 'accent' : lessonProgress.status === 'in-progress' ? 'sun' : 'neutral'}>
                  {complete ? 'Completed' : lessonProgress.status === 'in-progress' ? 'In progress' : 'Not started'}
                </Badge>
              </Link>
            );
          })}
        </div>
        <div className="mt-5">
          <Link href={`/units/${definition.unitId}`} className={buttonStyles('secondary', 'sm')}>
            Back to unit
          </Link>
        </div>
      </Card>
    );
  }

  const breakdown = summary
    ? Object.entries(buildTagBreakdown(summary)).sort((a, b) => b[1].total - a[1].total)
    : [];
  const reviewLinks = Object.fromEntries(
    questions.map((question) => [
      question.exercise.id,
      { href: question.reviewHref, label: question.reviewLabel },
    ]),
  );

  return (
    <div className="space-y-6">
      {quizProgress && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="font-bold text-ink">Best: {quizProgress.bestScore ?? 0}%</span>
              <span className="text-ink-muted">Last: {quizProgress.lastScore ?? 0}%</span>
              <span className="text-ink-muted">
                {quizProgress.attempts} attempt{quizProgress.attempts === 1 ? '' : 's'}
              </span>
            </div>
            <Badge tone={quizProgress.lastPassed ? 'accent' : 'neutral'}>
              {quizProgress.lastPassed ? 'Passed last time' : 'Not passed yet'}
            </Badge>
          </div>
        </Card>
      )}

      <ExerciseRunner
        exercises={questions.map((question) => question.exercise)}
        title={definition.title}
        description={`${questions.length} questions from the lessons. Pass mark: ${definition.passScore}%. No timer, unlimited retries.`}
        mode="check"
        passScore={definition.passScore}
        onFinish={handleFinish}
        onRetry={() => setSummary(null)}
        reviewLinks={reviewLinks}
      />

      {summary && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-ink">Skill breakdown</h2>
              <p className="mt-1 text-sm text-ink-muted">Where the score came from. Use it to choose what to review.</p>
            </div>
            <Badge tone={summary.passed ? 'accent' : 'rose'}>{summary.passed ? 'Passed' : 'Review and retry'}</Badge>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {breakdown.map(([tag, data]) => {
              const percent = data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0;
              return (
                <div key={tag} className="rounded-lg border border-line bg-paper p-3">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold capitalize text-ink">{tag}</span>
                    <span className="text-ink-muted">
                      {data.correct}/{data.total}
                    </span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-paper-strong">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
