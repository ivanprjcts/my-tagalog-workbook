'use client';

import { Fragment, useState } from 'react';
import type {
  DialogueSection,
  LessonSection,
  PatternSection,
  SyllablesSection,
  TableSection,
  TextSection,
} from '@/content/schema';
import { Callout } from '@/components/ui/Callout';
import { InlineText } from '@/components/ui/InlineText';
import { PRONUNCIATIONS } from '@/content/pronunciations';
import { cn } from '@/components/ui/cn';
import { AudioButton } from './AudioButton';

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 text-2xl font-black tracking-tight text-ink">{children}</h2>;
}

function TextBlock({ section }: { section: TextSection }) {
  return (
    <section>
      {section.title && <SectionTitle>{section.title}</SectionTitle>}
      <div className="prose-lesson text-ink">
        {section.paragraphs.map((paragraph, index) => (
          <p key={index}>
            <InlineText text={paragraph} />
          </p>
        ))}
        {section.bullets && (
          <ul>
            {section.bullets.map((bullet, index) => (
              <li key={index}>
                <InlineText text={bullet} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function PatternBlock({ section }: { section: PatternSection }) {
  return (
    <section>
      <SectionTitle>{section.title}</SectionTitle>
      {section.pattern && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-accent-soft px-4 py-3 font-mono text-base font-bold text-accent-strong">
          {section.pattern}
        </div>
      )}
      <p className="mb-4 leading-relaxed text-ink">
        <InlineText text={section.explanation} />
      </p>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead className="bg-paper-strong text-xs font-bold uppercase tracking-widest text-ink-muted">
            <tr>
              <th className="px-4 py-3">Tagalog</th>
              <th className="px-4 py-3">English</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-white">
            {section.examples.map((example, index) => (
              <tr key={index}>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{example.tagalog}</span>
                    <AudioButton text={example.tagalog} compact label="Audio" />
                  </div>
                  {(example.ipa ?? PRONUNCIATIONS[example.tagalog]) && (
                    <div className="mt-1 font-mono text-xs text-ink-muted">
                      {example.ipa ?? PRONUNCIATIONS[example.tagalog]}
                    </div>
                  )}
                  {example.explanation && <p className="mt-1 text-xs text-ink-muted">{example.explanation}</p>}
                </td>
                <td className="px-4 py-3 text-ink-muted">{example.english}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {section.commonMistake && (
        <Callout variant="mistake" className="mt-4">
          <p>
            <span className="font-semibold">Instead of:</span>{' '}
            <InlineText text={section.commonMistake.wrong} />
          </p>
          <p className="mt-1">
            <span className="font-semibold">Say:</span>{' '}
            <InlineText text={section.commonMistake.right} />
          </p>
          <p className="mt-2 text-ink-muted">
            <InlineText text={section.commonMistake.explanation} />
          </p>
        </Callout>
      )}
    </section>
  );
}

function TableBlock({ section }: { section: TableSection }) {
  return (
    <section>
      <SectionTitle>{section.title}</SectionTitle>
      {section.description && (
        <p className="mb-4 max-w-3xl leading-relaxed text-ink-muted">
          <InlineText text={section.description} />
        </p>
      )}
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[38rem] text-left text-sm">
          <thead className="bg-paper-strong text-xs font-bold uppercase tracking-widest text-ink-muted">
            <tr>
              <th scope="col" className="px-4 py-3">
                Comparison
              </th>
              {section.columns.map((column) => (
                <th key={column} scope="col" className="px-4 py-3">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-white">
            {section.rows.map((row) => (
              <tr key={row.label}>
                <th
                  scope="row"
                  className="px-4 py-3 align-top text-xs font-bold uppercase tracking-wide text-ink-muted"
                >
                  {row.label}
                </th>
                {row.values.map((value, index) => (
                  <td key={index} className="whitespace-pre-line px-4 py-3 align-top leading-relaxed text-ink">
                    <InlineText text={value} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {section.note && (
        <p className="mt-3 text-sm text-ink-muted">
          <InlineText text={section.note} />
        </p>
      )}
    </section>
  );
}

function SyllableChips({ syllables, keyPrefix }: { syllables: string[]; keyPrefix: string }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        {syllables.map((syllable, index) => (
          <Fragment key={`${keyPrefix}-${syllable}-${index}`}>
            {index > 0 && (
              <span aria-hidden="true" className="text-sm text-ink-muted">
                ·
              </span>
            )}
            <span className="rounded-lg border border-emerald-200 bg-accent-soft px-2.5 py-1 font-mono text-sm font-bold text-accent-strong">
              {syllable}
            </span>
          </Fragment>
        ))}
      </div>
      <span className="sr-only">Read as {syllables.join('-')}</span>
    </>
  );
}

function SyllablesBlock({ section }: { section: SyllablesSection }) {
  return (
    <section>
      <SectionTitle>{section.title}</SectionTitle>
      {section.description && (
        <p className="mb-5 max-w-3xl leading-relaxed text-ink-muted">
          <InlineText text={section.description} />
        </p>
      )}

      {section.drills && (
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          {section.drills.map((drill) => (
            <div key={drill.consonant} className="rounded-xl border border-line bg-paper p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-ink-muted">
                <span className="font-mono text-base font-black normal-case tracking-normal text-accent-strong">
                  {drill.consonant}
                </span>
                <span>+ vowels</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {drill.syllables.map((syllable) => (
                  <span
                    key={syllable}
                    className="rounded-md border border-line bg-white px-2 py-1 font-mono text-sm font-semibold text-ink"
                  >
                    {syllable}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {section.words.map((item) => (
          <li key={item.word} className="rounded-xl border border-line bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="text-lg font-black text-ink">{item.word}</span>
              <span className="text-sm text-ink-muted">{item.english}</span>
            </div>
            <div className="mt-3">
              <SyllableChips syllables={item.syllables} keyPrefix={item.word} />
            </div>
          </li>
        ))}
      </ul>

      {section.contrasts && (
        <div className="mt-8 border-t border-line pt-6">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="h-4 w-1 rounded-full bg-amber-400" />
            <h3 className="text-base font-bold text-ink">Spanish-speaker watch-outs</h3>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            These words look familiar, but Tagalog keeps the consonants and vowels in different syllables.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {section.contrasts.map((item) => (
              <li key={item.word} className="rounded-xl border border-line bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="text-base font-black text-ink">{item.word}</span>
                  <span className="text-sm text-ink-muted">{item.english}</span>
                </div>
                <div className="mt-2">
                  <SyllableChips syllables={item.syllables} keyPrefix={item.word} />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  <InlineText text={item.note} />
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function DialogueBlock({
  section,
  translationsDefaultVisible,
}: {
  section: DialogueSection;
  translationsDefaultVisible: boolean;
}) {
  const [showEnglish, setShowEnglish] = useState(translationsDefaultVisible);

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <SectionTitle>{section.title}</SectionTitle>
        <button
          type="button"
          onClick={() => setShowEnglish((value) => !value)}
          className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-ink-muted hover:border-accent hover:text-accent-strong"
          aria-pressed={showEnglish}
        >
          {showEnglish ? 'Hide translation' : 'Show translation'}
        </button>
      </div>
      {section.context && <p className="mb-4 text-sm italic text-ink-muted">{section.context}</p>}
      <div className="space-y-3">
        {section.lines.map((line, index) => (
          <div
            key={index}
            className={cn(
              'rounded-xl border border-line bg-white p-4 shadow-sm',
              index % 2 === 1 && 'bg-paper/70',
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-accent-strong">{line.speaker}</span>
              <AudioButton text={line.audioText ?? line.tagalog} speaker={line.speaker} compact label="Audio" />
            </div>
            <p className="mt-1 text-lg font-semibold leading-snug text-ink">{line.tagalog}</p>
            {showEnglish && <p className="mt-1 text-sm text-ink-muted">{line.english}</p>}
          </div>
        ))}
      </div>
      {section.comprehension && (
        <p className="mt-3 rounded-lg border border-line bg-paper p-3 text-sm text-ink-muted">
          <strong className="text-ink">Check:</strong> {section.comprehension}
        </p>
      )}
    </section>
  );
}

function ReviewBlock({ section }: { section: Extract<LessonSection, { type: 'review' }> }) {
  return (
    <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
      <h2 className="text-xl font-black text-ink">{section.title}</h2>
      <ul className="mt-3 space-y-2">
        {section.items.map((item) => (
          <li key={item} className="flex gap-2 text-sm text-ink">
            <span aria-hidden="true" className="text-accent-strong">✓</span>
            <span><InlineText text={item} /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LessonSectionView({
  section,
  translationsDefaultVisible = false,
}: {
  section: LessonSection;
  translationsDefaultVisible?: boolean;
}) {
  switch (section.type) {
    case 'text':
      return <TextBlock section={section} />;
    case 'pattern':
      return <PatternBlock section={section} />;
    case 'dialogue':
      return <DialogueBlock section={section} translationsDefaultVisible={translationsDefaultVisible} />;
    case 'callout':
      return (
        <Callout variant={section.variant} title={section.title}>
          {section.paragraphs.map((paragraph, index) => (
            <p key={index}>
              <InlineText text={paragraph} />
            </p>
          ))}
          {section.bullets && (
            <ul>
              {section.bullets.map((bullet, index) => (
                <li key={index}>
                  <InlineText text={bullet} />
                </li>
              ))}
            </ul>
          )}
        </Callout>
      );
    case 'review':
      return <ReviewBlock section={section} />;
    case 'table':
      return <TableBlock section={section} />;
    case 'syllables':
      return <SyllablesBlock section={section} />;
    default:
      return null;
  }
}
