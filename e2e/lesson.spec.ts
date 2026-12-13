import { expect, test, type Page } from '@playwright/test';

const LESSON = '/units/unit-1/lessons/sounds-and-spelling';

async function completeSoundsLessonCheck(page: Page) {
  const check = page.locator('#lesson-check');

  await check.getByLabel('28 letters', { exact: true }).check();
  await check.getByRole('button', { name: 'Check answer' }).click();
  await check.getByRole('button', { name: 'Next question' }).click();

  await check.getByLabel('Ng', { exact: true }).check();
  await check.getByRole('button', { name: 'Check answer' }).click();
  await check.getByRole('button', { name: 'Next question' }).click();

  await check.getByLabel('salita', { exact: true }).check();
  await check.getByRole('button', { name: 'Check answer' }).click();
  await check.getByRole('button', { name: 'Next question' }).click();

  await check.getByPlaceholder('Type the missing word').fill('bahay');
  await check.getByRole('button', { name: 'Check answer' }).click();
  await check.getByRole('button', { name: 'Next question' }).click();

  await check.getByLabel('Match for a').selectOption({ label: 'a vowel' });
  await check.getByLabel('Match for b').selectOption({ label: 'a consonant' });
  await check.getByLabel('Match for ng').selectOption({ label: 'the /ŋ/ sound' });
  await check.getByRole('button', { name: 'Check answer' }).click();
  await check.getByRole('button', { name: 'Next question' }).click();

  await check.getByLabel('Good evening').check();
  await check.getByRole('button', { name: 'Check answer' }).click();
  await check.getByRole('button', { name: 'Finish' }).click();
}

test('lesson renders and the first practice question gives feedback', async ({ page }) => {
  await page.goto(LESSON);
  await expect(page.getByRole('heading', { name: 'Sounds and spelling', level: 1 })).toBeVisible();
  await expect(page.getByText('/ˈbasa/').first()).toBeVisible();
  await expect(page.getByText('/ˈbahaj/').first()).toBeVisible();
  await expect(page.getByText('/aˈma/').first()).toBeVisible();
  await expect(page.getByText('/ˈoɾas/').first()).toBeVisible();
  await expect(page.getByText('/ˈulo/').first()).toBeVisible();
  const vowels = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Five vowels: a, e, i, o, u' }) });
  await expect(vowels.locator('mark')).toHaveCount(5);

  const alphabetTable = page.getByRole('table').filter({ hasText: 'Abakada (20 letters)' });
  await expect(alphabetTable).toBeVisible();
  await expect(alphabetTable.getByRole('row', { name: /Added letters/ })).toContainText('c f j ñ q v x z');

  const syllables = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Read in syllables' }) });
  await expect(syllables.getByText('simbahan')).toBeVisible();
  await expect(syllables.getByText('sim', { exact: true })).toBeVisible();
  await expect(syllables.getByRole('heading', { name: 'Spanish-speaker watch-outs' })).toBeVisible();
  await expect(syllables.getByText('eskuwela')).toBeVisible();
  await expect(syllables.getByText('sil', { exact: true })).toBeVisible();
  await expect(page.getByText('Bagong estudyante ka ba?')).toBeVisible();

  const practice = page.locator('#practice');
  await expect(practice).toBeVisible();
  await expect(practice.getByText('Which pair is distinguished by stress alone?')).toBeVisible();
  await practice.getByLabel('báka / baká', { exact: true }).check();
  await practice.getByRole('button', { name: 'Check answer' }).click();
  await expect(practice.getByText('Correct', { exact: true })).toBeVisible();
  await practice.getByRole('button', { name: 'Next question' }).click();
  await expect(practice.getByText('How many letters are in the modern Filipino alphabet?')).toBeVisible();
});

test('shuffled lesson options hydrate without a mismatch warning', async ({ page }) => {
  const hydrationErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && /hydrat/i.test(message.text())) {
      hydrationErrors.push(message.text());
    }
  });

  await page.goto(LESSON);
  await expect(page.locator('#practice')).toBeVisible();

  expect(hydrationErrors).toEqual([]);
});

test('lesson check records completion and survives a reload', async ({ page }) => {
  await page.goto(LESSON);
  await completeSoundsLessonCheck(page);

  const check = page.locator('#lesson-check');
  await expect(check.getByText('Passed', { exact: true })).toBeVisible();
  await expect(check.getByRole('heading', { name: /100%/ })).toBeVisible();

  await page.reload();
  await expect(page.getByText('Completed', { exact: true }).first()).toBeVisible();
});

test('unit page shows completed progress after a lesson check', async ({ page }) => {
  await page.goto(LESSON);
  await completeSoundsLessonCheck(page);
  await expect(page.locator('#lesson-check').getByText('Passed', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Back to unit' }).click();
  await expect(page.getByRole('heading', { name: 'Sounds & Survival', level: 1 })).toBeVisible();

  const card = page.getByRole('link', { name: /Sounds and spelling/ }).first();
  await expect(card.getByText('Completed', { exact: true })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: '1 of 6 lessons complete' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Continue unit' })).toHaveAttribute(
    'href',
    '/units/unit-1/lessons/greetings-and-politeness',
  );
});

test('lesson audio uses a pre-recorded Tagalog file', async ({ page }) => {
  await page.goto(LESSON);
  const responsePromise = page.waitForResponse(
    (response) => response.url().includes('/audio/') && response.url().endsWith('.mp3'),
  );
  await page.getByRole('button', { name: 'Listen to titik' }).click();
  const response = await responsePromise;
  expect([200, 206]).toContain(response.status());
  await expect(page.getByText(/No Tagalog voice|no Tagalog device voice/)).toHaveCount(0);
});

test('stress and glottal minimal pairs use the custom recordings', async ({ page }) => {
  await page.goto(LESSON);
  const pairs = [
    ['báka', 'baka-first-stress.mp3'],
    ['baká', 'baka-final-stress.mp3'],
    ['bása', 'basa-read.mp3'],
    ['basâ', 'basa-wet.mp3'],
  ] as const;

  for (const [word, file] of pairs) {
    const responsePromise = page.waitForResponse((response) => response.url().includes(`/audio/custom/${file}`));
    await page.getByRole('button', { name: `Listen to ${word}` }).click();
    expect([200, 206]).toContain((await responsePromise).status());
  }
});

test('review session grades a card and persists the schedule', async ({ page }) => {
  await page.goto('/review');
  await page.getByRole('button', { name: 'Start review' }).click();
  await page.getByRole('button', { name: 'Show answer' }).click();
  await page.getByRole('button', { name: 'Good', exact: true }).click();
  await expect(page.getByText('Card 2 of 10')).toBeVisible();

  const cards = await page.evaluate(() => {
    const raw = localStorage.getItem('tagalog-workbook-progress-v2');
    return raw ? Object.keys(JSON.parse(raw).cards).length : 0;
  });
  expect(cards).toBe(1);
});

test('Unit 2 lessons load and the first exercise gives feedback', async ({ page }) => {
  await page.goto('/units/unit-2/lessons/ang-ng-sa');
  await expect(page.getByRole('heading', { name: 'Ang, ng and sa', level: 1 })).toBeVisible();
  const practice = page.locator('#practice');
  await practice.getByLabel('ang', { exact: true }).check();
  await practice.getByRole('button', { name: 'Check answer' }).click();
  await expect(practice.getByText('Correct', { exact: true })).toBeVisible();

  const slugs = ['si-ni-kay', 'ito-iyan-iyon', 'adjectives-and-linker', 'possession', 'descriptions-and-family'];
  for (const slug of slugs) {
    await page.goto(`/units/unit-2/lessons/${slug}`);
    await expect(page.locator('h1').first()).toBeVisible();
  }
});

test('Unit 2 unit quiz loads', async ({ page }) => {
  await page.goto('/units/unit-2/quiz');
  await expect(page.getByRole('heading', { name: /unit quiz/i, level: 1 })).toBeVisible();
  await expect(page.getByText('18 questions', { exact: true })).toBeVisible();
});

test('unit quiz is locked until all lessons are complete', async ({ page }) => {
  await page.goto('/units/unit-1/quiz');
  await expect(page.getByRole('heading', { name: /unit quiz/i, level: 1 })).toBeVisible();
  await expect(page.getByText('Unit quiz locked')).toBeVisible();
  await expect(page.getByText(/Complete all 6 lessons/)).toBeVisible();
});

test('unit quiz unlocks and grades the first question', async ({ page }) => {
  await page.addInitScript(() => {
    const lessonIds = [
      'sounds-and-spelling',
      'greetings-and-politeness',
      'names-and-introductions',
      'people-and-pronouns',
      'numbers-and-money',
      'survival-phrases',
    ];
    const now = Date.now();
    const lessons = Object.fromEntries(
      lessonIds.map((lessonId) => [
        lessonId,
        {
          lessonId,
          status: 'completed',
          timeSpentMs: 0,
          attempts: 1,
          bestScore: 100,
          lastScore: 100,
          completedAt: now,
          updatedAt: now,
        },
      ]),
    );
    localStorage.setItem(
      'tagalog-workbook-progress-v2',
      JSON.stringify({
        schemaVersion: 2,
        lessons,
        cards: {},
        quizzes: {},
        activity: {},
        settings: { audioEnabled: true, translationVisible: false },
        lastAccess: now,
        createdAt: now,
      }),
    );
  });

  await page.goto('/units/unit-1/quiz');
  await expect(page.getByRole('heading', { name: /unit quiz/i, level: 1 })).toBeVisible();
  await expect(page.getByText('Unit quiz locked')).toHaveCount(0);
  await expect(page.getByText('Which Spanish-derived number means fifty?')).toBeVisible();
  await page.getByLabel('singkuwenta', { exact: true }).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.getByText('Correct', { exact: true })).toBeVisible();
});

test('lesson page has no horizontal overflow at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(LESSON);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test('unit page has no horizontal overflow at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/units/unit-1');
  await expect(page.getByText('Your progress')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});
