import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { A1_COURSE } from '../src/content/a1';

/**
 * Generates the pre-recorded Tagalog audio used by AudioButton.
 *
 * The static site must work without a Filipino speech voice installed in the
 * learner's browser. This script renders every text the UI can play, names the
 * file by a stable hash and writes src/content/audio-manifest.ts.
 *
 * Dialogue lines are rendered per speaker: Ana, Mrs. Reyes, Carla and the
 * Vendor use the default voice, while Ben and Lito use the second voice so the
 * two sides of a conversation sound different.
 *
 * Requires the Python edge-tts package:
 *   python3 -m pip install --user edge-tts
 *
 * Run:
 *   npm run audio:generate
 */

const DEFAULT_VOICE = process.env.TAGALOG_TTS_VOICE ?? 'fil-PH-BlessicaNeural';
const SECOND_VOICE = process.env.TAGALOG_TTS_SECOND_VOICE ?? 'fil-PH-AngeloNeural';
const RATE = process.env.TAGALOG_TTS_RATE ?? '-5%';
const OUTPUT_DIR = resolve('public/audio');
const MANIFEST_PATH = resolve('src/content/audio-manifest.ts');
const CONCURRENCY = 4;

const SPEAKER_VOICES: Record<string, string> = {
  Ana: DEFAULT_VOICE,
  'Mrs. Reyes': DEFAULT_VOICE,
  Carla: DEFAULT_VOICE,
  Vendor: DEFAULT_VOICE,
  Ben: SECOND_VOICE,
  Lito: SECOND_VOICE,
};

type Recording = { text: string; voice: string };
type DialogueLine = { speaker: string; text: string; voice: string };

function voiceForSpeaker(speaker: string): string {
  return SPEAKER_VOICES[speaker] ?? DEFAULT_VOICE;
}

function collectRecordings(): { texts: string[]; dialogue: DialogueLine[] } {
  const texts = new Set<string>();
  const dialogue = new Map<string, DialogueLine>();
  for (const unit of A1_COURSE.units) {
    for (const lesson of unit.lessons) {
      for (const entry of lesson.vocabulary) texts.add(entry.audioText ?? entry.tagalog);
      for (const section of lesson.sections) {
        if (section.type === 'dialogue') {
          for (const line of section.lines) {
            const text = line.audioText ?? line.tagalog;
            texts.add(text);
            dialogue.set(`${line.speaker}\u0000${text}`, {
              speaker: line.speaker,
              text,
              voice: voiceForSpeaker(line.speaker),
            });
          }
        }
        if (section.type === 'pattern') {
          for (const example of section.examples) texts.add(example.tagalog);
        }
      }
      for (const exercise of lesson.exercises) {
        if (exercise.type === 'listening' || exercise.type === 'dictation') texts.add(exercise.audioText);
      }
      for (const question of lesson.check.questions) {
        if (question.type === 'listening' || question.type === 'dictation') texts.add(question.audioText);
      }
    }
  }
  return {
    texts: [...texts].sort((a, b) => a.localeCompare(b, 'en')),
    dialogue: [...dialogue.values()].sort(
      (a, b) => a.speaker.localeCompare(b.speaker, 'en') || a.text.localeCompare(b.text, 'en'),
    ),
  };
}

function fileFor(text: string, voice: string): string {
  // Keep default-voice filenames stable across regenerations; only alternate
  // voices include the voice in the hash.
  const key = voice === DEFAULT_VOICE ? text : `${voice}\u0000${text}`;
  const hash = createHash('sha1').update(key).digest('hex').slice(0, 16);
  return join(OUTPUT_DIR, `${hash}.mp3`);
}

function publicPath(text: string, voice: string): string {
  return `/audio/${fileFor(text, voice).split('/').pop()}`;
}

function runEdgeTts(text: string, voice: string, output: string): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    execFile(
      'python3',
      ['-m', 'edge_tts', '--voice', voice, '--rate', RATE, '--text', text, '--write-media', output],
      { env: process.env, maxBuffer: 1024 * 1024 },
      (error) => {
        if (error) reject(error);
        else resolvePromise();
      },
    );
  });
}

async function withRetry(recording: Recording, output: string, attempts = 3): Promise<void> {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await runEdgeTts(recording.text, recording.voice, output);
      if (existsSync(output) && statSync(output).size > 500) return;
    } catch {
      // Retry transient network or service errors.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 800 * attempt));
  }
  throw new Error(`Could not generate audio for: ${recording.text}`);
}

async function main() {
  if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR, { recursive: true });

  const { texts, dialogue } = collectRecordings();

  const jobs = new Map<string, Recording>();
  for (const text of texts) {
    jobs.set(`${DEFAULT_VOICE}\u0000${text}`, { text, voice: DEFAULT_VOICE });
  }
  for (const line of dialogue) {
    jobs.set(`${line.voice}\u0000${line.text}`, { text: line.text, voice: line.voice });
  }

  const manifest: Record<string, string> = {};
  for (const text of texts) manifest[text] = publicPath(text, DEFAULT_VOICE);

  const dialogueManifest: Record<string, Record<string, string>> = {};
  for (const line of dialogue) {
    dialogueManifest[line.speaker] ??= {};
    dialogueManifest[line.speaker][line.text] = publicPath(line.text, line.voice);
  }

  const queue = [...jobs.values()].filter(({ text, voice }) => {
    const file = fileFor(text, voice);
    return !(existsSync(file) && statSync(file).size > 500);
  });

  console.log(
    `${jobs.size} unique recordings (${texts.length} texts, ${dialogue.length} dialogue lines), ` +
      `${queue.length} need audio.`,
  );

  let done = 0;
  let failed = 0;
  const missing: string[] = [];
  async function worker() {
    while (queue.length > 0) {
      const recording = queue.shift();
      if (!recording) return;
      try {
        await withRetry(recording, fileFor(recording.text, recording.voice));
      } catch {
        failed += 1;
        missing.push(`${recording.voice}: ${recording.text}`);
      }
      done += 1;
      if (done % 25 === 0 || done === jobs.size) {
        console.log(`  ${done}/${jobs.size} processed, ${failed} failed`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const manifestLines = Object.entries(manifest)
    .sort(([a], [b]) => a.localeCompare(b, 'en'))
    .map(([text, path]) => `  ${JSON.stringify(text)}: ${JSON.stringify(path)},`);

  const dialogueLines = Object.entries(dialogueManifest)
    .sort(([a], [b]) => a.localeCompare(b, 'en'))
    .map(([speaker, entries]) => {
      const lines = Object.entries(entries)
        .sort(([a], [b]) => a.localeCompare(b, 'en'))
        .map(([text, path]) => `    ${JSON.stringify(text)}: ${JSON.stringify(path)},`);
      return `  ${JSON.stringify(speaker)}: {\n${lines.join('\n')}\n  },`;
    });

  writeFileSync(
    MANIFEST_PATH,
    `// Generated by scripts/generate-audio.ts. Do not edit by hand.\n` +
      `export const AUDIO_MANIFEST: Record<string, string> = {\n${manifestLines.join('\n')}\n};\n\n` +
      `export const DIALOGUE_AUDIO_MANIFEST: Record<string, Record<string, string>> = {\n${dialogueLines.join('\n')}\n};\n`,
  );

  console.log(`Manifest written to ${MANIFEST_PATH}`);
  if (missing.length > 0) {
    console.error(`Missing audio (${missing.length}):`);
    for (const text of missing.slice(0, 20)) console.error(`- ${text}`);
    process.exit(1);
  }
}

void main();
