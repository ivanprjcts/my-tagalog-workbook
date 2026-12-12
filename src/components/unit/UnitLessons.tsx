'use client';

import { getUnitProgressSummary } from '@/lib/progress/selectors';
import { useProgress } from '@/lib/progress/useProgress';
import { useHydrated } from '@/lib/useHydrated';
import { LessonCard, type LessonCardData } from '@/components/LessonCard';
import { ProgressBar } from '@/components/ui/ProgressBar';

export function UnitLessons({ lessons }: { lessons: LessonCardData[] }) {
  const { progress, getLessonProgress } = useProgress(lessons.length);
  const hydrated = useHydrated();
  const summary = getUnitProgressSummary(
    progress,
    lessons.map((lesson) => lesson.id),
  );

  if (lessons.length === 0) return null;

  return (
    <div>
      <div className="mb-5 rounded-xl border border-line bg-white p-4 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-widest text-ink-muted">Your progress</h3>
        <div className="mt-3" aria-live="polite">
          {hydrated ? (
            <ProgressBar
              value={summary.completionPercent}
              label={`${summary.lessonsCompleted} of ${summary.totalLessons} lessons complete`}
            />
          ) : (
            <div>
              <p className="mb-2 text-xs font-semibold text-ink-muted">Loading progress…</p>
              <div aria-hidden="true" className="h-2.5 w-full animate-pulse rounded-full bg-paper-strong" />
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {lessons.map((lesson) => (
          <LessonCard
            key={lesson.id}
            lesson={lesson}
            available
            status={hydrated ? getLessonProgress(lesson.id).status : undefined}
          />
        ))}
      </div>
    </div>
  );
}
