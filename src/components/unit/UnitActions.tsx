'use client';

import Link from 'next/link';
import { getUnitProgressSummary } from '@/lib/progress/selectors';
import { useProgress } from '@/lib/progress/useProgress';
import { UnitQuizLink } from '@/components/lesson/UnitQuizLink';
import { buttonStyles } from '@/components/ui/Button';

export interface UnitActionLesson {
  id: string;
  slug: string;
}

const ACTION_LABELS = {
  start: 'Start this unit',
  continue: 'Continue unit',
  review: 'Review unit',
} as const;

export function UnitActions({
  unitId,
  lessons,
  showQuiz,
}: {
  unitId: string;
  lessons: UnitActionLesson[];
  showQuiz: boolean;
}) {
  const { progress } = useProgress(lessons.length);
  const summary = getUnitProgressSummary(
    progress,
    lessons.map((lesson) => lesson.id),
  );
  const target = lessons.find((lesson) => lesson.id === summary.nextLessonId) ?? lessons[0];

  return (
    <>
      {target && (
        <Link href={`/units/${unitId}/lessons/${target.slug}`} className={buttonStyles('primary', 'md')}>
          {ACTION_LABELS[summary.action]}
        </Link>
      )}
      {showQuiz && <UnitQuizLink unitId={unitId} lessonIds={lessons.map((lesson) => lesson.id)} />}
    </>
  );
}
