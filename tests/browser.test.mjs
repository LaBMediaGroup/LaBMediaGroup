import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';

const root = path.resolve(import.meta.dirname, '..');
// Same reason as tests/site.test.mjs: only load the pages that actually ship,
// not the NAS's AppleDouble twins or the staging mockups sitting beside them.
const htmlFiles = listTrackedPages();

function listTrackedPages() {
  try {
    return execFileSync('git', ['ls-files', '-z', '*.html'], { cwd: root, encoding: 'utf8' })
      .split('\0')
      .filter((file) => file && !file.includes('/'))
      .sort();
  } catch {
    return fs.readdirSync(root).filter((file) => file.endsWith('.html') && !file.startsWith('._')).sort();
  }
}
const types = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
};

let server;
let browser;
let baseURL;

test.before(async () => {
  server = http.createServer((request, response) => {
    const requestPath = decodeURIComponent(new URL(request.url, 'http://local.test').pathname);
    const relative = requestPath === '/' ? 'index.html' : requestPath.replace(/^\/+/, '');
    const file = path.resolve(root, relative);
    if (!file.startsWith(`${root}${path.sep}`) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(200, { 'content-type': types[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  baseURL = `http://127.0.0.1:${address.port}`;
  browser = await chromium.launch({ headless: true });
});

test.after(async () => {
  await browser?.close();
  await new Promise((resolve) => server?.close(resolve));
});

test('pages load cleanly in mobile Chromium', async (t) => {
  for (const file of htmlFiles) {
    await t.test(file, async () => {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.route('**/*', (route) => {
        const url = route.request().url();
        if (url.startsWith(baseURL) || /^(?:data|blob):/.test(url)) route.continue();
        else route.abort('blockedbyclient');
      });
      await page.goto(`${baseURL}/${file}`, { waitUntil: 'domcontentloaded', timeout: 10_000 });
      await page.waitForTimeout(250);

      const state = await page.evaluate(() => {
        const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
        const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
        const brokenLocalImages = [...document.images]
          .filter((image) => {
            if (!(image.currentSrc || image.getAttribute('src'))) return false;
            try {
              return new URL(image.currentSrc || image.src, location.href).origin === location.origin;
            } catch (_) {
              return false;
            }
          })
          .filter((image) => image.complete && image.naturalWidth === 0)
          .map((image) => image.getAttribute('src'));
        return {
          duplicates,
          brokenLocalImages,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          overflowElements: [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 12).map(e => ({tag:e.tagName, class:e.className, right:Math.round(e.getBoundingClientRect().right), width:getComputedStyle(e).width,height:getComputedStyle(e).height,natural:e.naturalWidth}))
        };
      });

      assert.deepEqual(errors, [], `${file} raised browser errors`);
      assert.deepEqual(state.duplicates, [], `${file} has duplicate runtime IDs`);
      assert.deepEqual(state.brokenLocalImages, [], `${file} has broken local images`);
      assert.ok(state.overflow <= 1, `${file} overflows mobile viewport by ${state.overflow}px: ${JSON.stringify(state.overflowElements)}`);
      await page.close();
    });
  }
});

test('Golden Hour responds to date changes and exposes calculated windows', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const nativeRequest = window.requestAnimationFrame.bind(window);
    const nativeCancel = window.cancelAnimationFrame.bind(window);
    const pending = new Set();
    let peak = 0;
    window.requestAnimationFrame = (callback) => {
      let id;
      id = nativeRequest((stamp) => {
        pending.delete(id);
        callback(stamp);
      });
      pending.add(id);
      peak = Math.max(peak, pending.size);
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      pending.delete(id);
      nativeCancel(id);
    };
    window.__sunRafStats = {
      reset: () => { peak = pending.size; },
      read: () => ({ pending: pending.size, peak })
    };
  });
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(baseURL) || /^(?:data|blob):/.test(url)) route.continue();
    else route.abort('blockedbyclient');
  });
  await page.goto(`${baseURL}/sun.html?date=2026-08-01`, { waitUntil: 'domcontentloaded', timeout: 10_000 });
  const firstSunrise = await page.locator('#sunriseVal').textContent();
  assert.match(firstSunrise, /^6:2\d AM$/, 'default Shelby times should stay in Eastern time regardless of the test runner timezone');
  assert.equal(await page.locator('.phase-card').count(), 4);
  const initialAdvice = await page.locator('#advicePhrase').textContent();
  await page.locator('#timeSlider').evaluate((slider) => {
    slider.value = '400';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
  assert.equal(await page.locator('#advicePhrase').evaluate((element) => element.classList.contains('spin')), true);
  await page.waitForTimeout(450);
  const morningAdvice = await page.locator('#advicePhrase').textContent();
  assert.notEqual(morningAdvice, initialAdvice);
  assert.equal(await page.locator('#advicePhrase .advice-accent').count(), 1);
  assert.ok(parseFloat(await page.locator('.advice-phrase').evaluate((element) => getComputedStyle(element).fontSize)) >= 30);
  assert.ok(await page.locator('.sun-sky').evaluate((element) => element.getBoundingClientRect().height) >= 440, 'the compact desktop scene must not crowd the mobile composition');
  const daylightAdvice = new Set();
  for (const minute of [480, 600, 720, 840, 960, 1080, 1170]) {
    await page.locator('#timeSlider').evaluate((slider, value) => {
      slider.value = String(value);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }, minute);
    await page.waitForTimeout(430);
    daylightAdvice.add(await page.locator('#adviceA11y').textContent());
  }
  assert.ok(daylightAdvice.size >= 6, `daylight timeline exposed only ${daylightAdvice.size} distinct phrases`);
  await page.locator('#timeSlider').evaluate((slider) => {
    slider.value = '30';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(430);
  assert.match(await page.locator('#adviceA11y').textContent(), /night is quietest/i, 'pre-dawn must use its own time-specific guidance');
  await page.evaluate(() => window.__sunRafStats.reset());
  await page.locator('#timeSlider').evaluate((slider) => {
    for (let minute = 420; minute <= 1020; minute += 20) {
      slider.value = String(minute);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  await page.waitForTimeout(80);
  const rafStats = await page.evaluate(() => window.__sunRafStats.read());
  assert.ok(rafStats.peak <= 1, `timeline scrubbing created ${rafStats.peak} concurrent animation frames`);
  const layers = await page.evaluate(() => ({
    copy: Number(getComputedStyle(document.querySelector('.sun-advice-box')).zIndex),
    orb: Number(getComputedStyle(document.querySelector('.sun-orb')).zIndex)
  }));
  assert.ok(layers.copy > layers.orb, 'the sun must remain behind the quote');
  assert.ok(parseFloat(await page.locator('#selectedMoment').evaluate((element) => getComputedStyle(element).fontSize)) >= 9);
  assert.ok(parseFloat(await page.locator('#sunWind').evaluate((element) => getComputedStyle(element).opacity)) >= .75);
  await page.locator('#sunDate').fill('2026-12-01');
  await page.locator('#sunDate').dispatchEvent('change');
  assert.notEqual(await page.locator('#sunriseVal').textContent(), firstSunrise);
  assert.match(await page.locator('#plannerStatus').textContent(), /calculated locally/i);
  await page.close();
});

test('solar scenes hand daylight to moonlight without changing the weather composition', async () => {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce' });
  // These expected moon phases describe August 1, not the machine's current day.
  await page.addInitScript(() => {
    const OriginalDate = Date;
    const now = OriginalDate.parse('2026-08-01T16:00:00Z');
    window.Date = class extends OriginalDate {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    };
  });
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(baseURL) || /^(?:data|blob):/.test(url)) route.continue();
    else route.abort('blockedbyclient');
  });
  await page.goto(`${baseURL}/droneweather.html`, { waitUntil: 'domcontentloaded', timeout: 10_000 });
  assert.equal(await page.locator('.wx-scene-time').count(), 0, 'the weather scene must not carry a public time toolbar');
  assert.equal(await page.locator('#wxSceneTest').getAttribute('open'), null, 'the subtle scene preview stays collapsed');
  await page.evaluate(() => window.labSceneSetTime(720));
  assert.equal(await page.locator('#wxSceneStage').getAttribute('data-phase'), 'daylight');
  assert.equal(await page.locator('#wxSceneStage').getAttribute('data-sun'), 'visible');
  const daylightNightness = parseFloat(await page.locator('#wxSceneStage').evaluate((element) => element.style.getPropertyValue('--wx-nightness')));
  await page.evaluate(() => window.labSceneSetCloud(100));
  assert.equal(await page.locator('#wxSceneStage').getAttribute('data-cloud'), 'overcast');
  assert.equal(await page.locator('#wxSceneStage').getAttribute('data-cloud-transmission'), '0.080');
  assert.match(await page.locator('#wxScenePhase').textContent(), /overcast/i);
  await page.evaluate(() => window.labSceneSetCloud(0));
  assert.equal(await page.locator('#wxSceneStage').getAttribute('data-cloud-transmission'), '1.000');
  await page.evaluate(() => window.labSceneSetTime(480));
  assert.equal(await page.locator('#wxSceneStage').getAttribute('data-sun'), 'visible');
  assert.equal(await page.locator('#wxSceneStage').getAttribute('data-moon'), 'visible', 'the weather scene may show a daytime moon when the lunar arc calls for it');
  await page.evaluate(() => window.labSceneSetTime(1260));
  assert.equal(await page.locator('#wxSceneStage').getAttribute('data-sun'), 'hidden', '9 PM must not show a daytime sun');
  const duskNightness = parseFloat(await page.locator('#wxSceneStage').evaluate((element) => element.style.getPropertyValue('--wx-nightness')));
  assert.ok(duskNightness > daylightNightness, 'the scene should cool and darken as daylight leaves');
  await page.evaluate(() => window.labSceneSetTime(1380));
  assert.equal(await page.locator('#wxSceneStage').getAttribute('data-moon'), 'visible');
  assert.equal(await page.locator('#wxSceneStage').getAttribute('data-moon-phase'), 'waning-gibbous');
  assert.match(await page.locator('#wxSceneStage').getAttribute('data-moon-illumination'), /^8\d$/);
  const weatherMoonriseProgress = parseFloat(await page.locator('#wxSceneStage').getAttribute('data-moon-progress'));
  await page.evaluate(() => window.labSceneSetTime(120));
  assert.ok(parseFloat(await page.locator('#wxSceneStage').getAttribute('data-moon-progress')) > weatherMoonriseProgress, 'the weather moon should continue left to right overnight');
  assert.equal(await page.locator('.wx-deepdive[open]').count(), 0);
  assert.equal(await page.locator('#wxCanvas').count(), 1, 'the original weather canvas remains the weather composition');

  await page.goto(`${baseURL}/sun.html?date=2026-08-01`, { waitUntil: 'domcontentloaded', timeout: 10_000 });
  const heroLayout = await page.evaluate(() => {
    const hero = document.querySelector('.pg-hero').getBoundingClientRect();
    const date = document.querySelector('.hero-date').getBoundingClientRect();
    const ledes = [...document.querySelectorAll('.pg-hero .lede')].map((element) => element.getBoundingClientRect());
    return { heroLeft: hero.left, heroWidth: hero.width, dateLeft: date.left, ledes: ledes.map((rect) => ({ left: rect.left, width: rect.width })) };
  });
  assert.ok(heroLayout.dateLeft > heroLayout.heroLeft + heroLayout.heroWidth * .55, 'the desktop shoot date should use the open right side of the hero');
  assert.equal(heroLayout.ledes.length, 1, 'the hero introduction should be one paragraph, not an orphaned second column');
  assert.ok(heroLayout.ledes[0].width < heroLayout.heroWidth * .72, 'the introduction should hold a readable measure rather than run the full hero');
  await page.locator('#timeSlider').evaluate((slider) => {
    slider.value = '1252';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
  assert.ok(parseFloat(await page.locator('#sunOrb').evaluate((element) => element.style.top)) >= 89, 'the setting sun should cross the drawn horizon before fading');
  await page.locator('#timeSlider').evaluate((slider) => {
    slider.value = '1284';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
  assert.equal(await page.locator('#sunStage').getAttribute('data-sun'), 'hidden');
  assert.equal(await page.locator('#sunStage').getAttribute('data-moon'), 'hidden');
  assert.equal(await page.locator('#moonPhaseLabel').evaluate((element) => getComputedStyle(element).display), 'none', 'the lunar label should wait for the moon to enter the frame');
  await page.locator('#timeSlider').evaluate((slider) => {
    slider.value = '480';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
  assert.equal(await page.locator('#sunStage').getAttribute('data-sun'), 'visible');
  assert.equal(await page.locator('#sunStage').getAttribute('data-moon'), 'visible', 'a phase-aware moon may share the daytime sky with the sun');
  assert.match(await page.locator('#moonPhaseLabel').textContent(), /Waning gibbous · 9\d% moon/);
  await page.evaluate(() => window.labSunSetCloud(100));
  assert.equal(await page.locator('#sunStage').getAttribute('data-cloud'), 'overcast-now');
  assert.equal(await page.locator('#sunStage').getAttribute('data-cloud-transmission'), '0.080');
  assert.ok(parseFloat(await page.locator('#sunStage').evaluate((element) => element.style.getPropertyValue('--cloud-opacity'))) >= .85);
  assert.match(await page.locator('#phaseVal').textContent(), /Overcast now/);
  await page.evaluate(() => window.labSunSetCloud(0));
  assert.equal(await page.locator('#sunStage').getAttribute('data-cloud-transmission'), '1.000');
  await page.locator('#timeSlider').evaluate((slider) => {
    slider.value = '1380';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const moonriseLeft = parseFloat(await page.locator('#moonOrb').evaluate((element) => element.style.left));
  await page.locator('#timeSlider').evaluate((slider) => {
    slider.value = '120';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
  assert.equal(await page.locator('#sunStage').getAttribute('data-phase'), 'night');
  assert.equal(await page.locator('#sunStage').getAttribute('data-sun'), 'hidden');
  assert.equal(await page.locator('#sunStage').getAttribute('data-moon'), 'visible');
  assert.ok(parseFloat(await page.locator('#moonOrb').evaluate((element) => getComputedStyle(element).opacity)) > .5);
  assert.ok(parseFloat(await page.locator('#moonOrb').evaluate((element) => element.style.left)) > moonriseLeft, 'the moon should travel left to right after rising');
  assert.equal(await page.locator('#moonFace').count(), 1, 'the moon phase should have its own rendered face');
  assert.equal(await page.locator('#sunNatureCanvas').count(), 1, 'Golden Hour owns a separate wide nature canvas');
  const adviceVisuals = await page.evaluate(() => ({
    bottom: parseFloat(getComputedStyle(document.querySelector('.sun-advice-box')).bottom),
    fadeLeft: parseFloat(getComputedStyle(document.querySelector('.sun-advice-box'), '::before').left),
    fadeRight: parseFloat(getComputedStyle(document.querySelector('.sun-advice-box'), '::before').right),
    fadeFilter: getComputedStyle(document.querySelector('.sun-advice-box'), '::before').filter,
    skyHeight: document.querySelector('.sun-sky').getBoundingClientRect().height,
    stageHeight: document.querySelector('.sun-stage').getBoundingClientRect().height
  }));
  assert.ok(adviceVisuals.bottom >= 62, 'the desktop quote should sit comfortably above the horizon');
  assert.ok(adviceVisuals.skyHeight <= 280, `the desktop sky should stay panoramic, not ${adviceVisuals.skyHeight}px tall`);
  assert.ok(adviceVisuals.stageHeight <= 420, `the complete desktop scene should keep its conditions visible, not run ${adviceVisuals.stageHeight}px tall`);
  assert.ok(adviceVisuals.fadeLeft <= -80 && adviceVisuals.fadeRight <= -200, 'the quote vignette must fade beyond its visible copy box');
  assert.match(adviceVisuals.fadeFilter, /blur\(/, 'the quote vignette edge should be feathered');
  await page.close();
});

test('flight checklist stays hidden until requested, then persists and celebrates completion', async () => {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, reducedMotion: 'no-preference' });
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(baseURL) || /^(?:data|blob):/.test(url)) route.continue();
    else route.abort('blockedbyclient');
  });
  await page.goto(`${baseURL}/droneweather.html`, { waitUntil: 'domcontentloaded', timeout: 10_000 });
  const checklist = page.locator('#lab-flight-checklist');
  assert.equal(await checklist.getAttribute('data-mode'), 'closed');
  assert.equal(await checklist.isVisible(), false);
  await page.locator('[data-open-flight-checklist]').click();
  assert.equal(await checklist.getAttribute('data-mode'), 'open');
  assert.equal(await page.locator('[data-open-flight-checklist]').getAttribute('aria-expanded'), 'true');
  for (const id of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6']) {
    await checklist.locator(`[data-fc-check="${id}"]`).check({ force: true });
  }
  const firstGroup = checklist.locator('[data-fc-group="0"]');
  assert.equal(await firstGroup.evaluate((element) => element.classList.contains('is-complete')), true);
  assert.equal(await firstGroup.evaluate((element) => element.classList.contains('celebrate')), true);
  assert.match(await firstGroup.locator('[data-fc-group-state]').textContent(), /Ready/);
  assert.ok(parseFloat(await checklist.locator('.fc-panel').evaluate((element) => getComputedStyle(element).borderRadius)) >= 8);
  assert.ok(parseFloat(await checklist.locator('[data-fc-check="a1"]').locator('..').evaluate((element) => getComputedStyle(element).fontSize)) >= 12);

  const grip = checklist.locator('[data-fc-resize]');
  const gripBox = await grip.boundingBox();
  const beforeResize = await checklist.boundingBox();
  assert.ok(gripBox && beforeResize);
  await page.mouse.move(gripBox.x + gripBox.width / 2, gripBox.y + gripBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(gripBox.x + gripBox.width / 2 - 70, gripBox.y + gripBox.height / 2 - 70, { steps: 5 });
  await page.mouse.up();
  const afterResize = await checklist.boundingBox();
  assert.ok(afterResize.width < beforeResize.width - 40);
  assert.ok(afterResize.height < beforeResize.height - 40);
  const savedSize = await checklist.evaluate((element) => ({ width: parseFloat(element.style.width), height: parseFloat(element.style.height) }));

  await checklist.locator('[data-fc="minimize"]').click();
  assert.equal(await checklist.getAttribute('data-mode'), 'minimized');
  await page.goto(`${baseURL}/sun.html`, { waitUntil: 'domcontentloaded', timeout: 10_000 });
  assert.equal(await page.locator('#lab-flight-checklist').getAttribute('data-mode'), 'minimized');
  assert.equal(await page.locator('[data-fc-check="a1"]').isChecked(), true);
  await page.locator('[data-fc="minimize"]').click();
  assert.deepEqual(await page.locator('#lab-flight-checklist').evaluate((element) => ({ width: parseFloat(element.style.width), height: parseFloat(element.style.height) })), savedSize);
  for (const id of ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6']) {
    await page.locator(`[data-fc-check="${id}"]`).check({ force: true });
  }
  assert.equal(await page.locator('#lab-flight-checklist').getAttribute('data-complete'), 'true');
  assert.match(await page.locator('.fc-ready').textContent(), /Go fly/i);
  assert.equal(await page.locator('.fc-ready').isVisible(), true);
  await page.waitForTimeout(700);
  assert.equal(await page.locator('.fc-body').evaluate((element) => element.scrollTop), 0);
  await page.locator('[data-fc="close"]').click();
  assert.equal(await page.locator('#lab-flight-checklist').getAttribute('data-mode'), 'closed');
  assert.equal(await page.locator('#lab-flight-checklist').isVisible(), false);
  await page.goto(`${baseURL}/droneweather.html`, { waitUntil: 'domcontentloaded', timeout: 10_000 });
  assert.equal(await page.locator('#lab-flight-checklist').isVisible(), false);
  await page.locator('[data-open-flight-checklist]').click();
  assert.equal(await page.locator('#lab-flight-checklist').getAttribute('data-mode'), 'open');
  assert.equal(await page.locator('#lab-flight-checklist').getAttribute('data-complete'), 'true');
  await page.close();
});

test('shared atmosphere panel works at narrow widths and remembers the palette', async () => {
  const context = await browser.newContext({ viewport: { width: 320, height: 740 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.route('**/*', route => route.request().url().startsWith(baseURL) ? route.continue() : route.abort());
  for (const file of ['tools.html', 'portfolio.html']) {
    await page.goto(`${baseURL}/${file}`);
    await page.locator('.appearance summary').click();
    await page.locator('[data-palette="forest"]').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'forest');
    assert.equal(await page.locator('[data-palette="forest"]').getAttribute('aria-pressed'), 'true');
    const box = await page.locator('.palette-panel').boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= 321, `${file}: palette stays within the viewport`);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.appearance').getAttribute('open'), null);
  }
  await context.close();
});

test('the reel enters a single screening room and Escape stops playback', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await page.route('**/*', route => route.request().url().startsWith(baseURL) ? route.continue() : route.abort());
  await page.goto(`${baseURL}/portfolio.html`);
  await page.locator('.theater-watch').click();
  assert.equal(await page.locator('.cinema-room').evaluate(el => el.open), true);
  assert.equal(await page.locator('.cinema-audience .audience-row').count(),5);
  assert.equal(await page.locator('.cinema-screen iframe').count(), 1);
  assert.equal(await page.locator('.theater-player iframe').count(), 0, 'the old inline player must not launch too');
  assert.match(await page.locator('.cinema-screen iframe').getAttribute('src'), /UAFQ5KU-6Jg/);
  assert.equal(await page.locator('video').evaluateAll(videos => videos.filter(v => !v.paused).length), 0);
  await page.keyboard.press('Escape');
  await page.locator('.cinema-screen iframe').waitFor({state:'detached'});
  assert.equal(await page.locator('.cinema-screen iframe').count(), 0);
  assert.equal(await page.locator('.theater-watch').evaluate(el => el === document.activeElement), true);
  await page.getByRole('button', { name: 'Watch Gone in the theater', exact: true }).click();
  assert.match(await page.locator('.cinema-screen iframe').getAttribute('src'), /v3u32w66o-E/);
  await page.getByRole('button', { name: 'Leave theater ×', exact: true }).click();
  await page.locator('.cinema-screen iframe').waitFor({state:'detached'});
  assert.equal(await page.locator('.cinema-screen iframe').count(), 0);
  await page.close();
});

test('tool index opens previews and supports keyboard controls', async () => {
  const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await page.route('**/*',r=>r.request().url().startsWith(baseURL)?r.continue():r.abort());
  await page.goto(`${baseURL}/tools.html`);
  assert.equal(await page.locator('#light').isVisible(),true);
  await page.waitForFunction(()=>document.querySelector('#ghSky').width>0);
  assert.equal(await page.locator('.gh-sky').getAttribute('data-phase'),'golden-evening');
  await page.locator('#ghScrub').press('Home');
  assert.equal(await page.locator('#ghClock').textContent(),'12:00 AM');
  assert.equal(await page.locator('.gh-sky').getAttribute('data-phase'),'night');
  await page.locator('#ghScrub').press('End');
  assert.equal(await page.locator('#ghClock').textContent(),'11:59 PM');
  assert.equal(await page.locator('#ghScrub').getAttribute('aria-valuetext'),'11:59 PM · Night');
  await page.locator('.bench-index a[href="#story"]').click();
  const before=await page.locator('#promptText').textContent();
  await page.locator('#promptBtn').click();
  await page.waitForFunction(previous=>document.querySelector('#promptText').textContent!==previous,before);
  await page.locator('.bench-index a[href="#assistant"]').press('Enter');
  assert.equal(new URL(page.url()).hash, '#assistant');
  assert.equal(await page.locator('.bench .tool:visible').count(),5);
  await page.close();
});

test('notebook category controls and search work without cover cards', async () => {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await page.route('**/*',r=>r.request().url().startsWith(baseURL)?r.continue():r.abort());
  await page.goto(`${baseURL}/resources.html`);
  assert.equal(await page.locator('.notebook-shelf').count(),0);
  await page.locator('.notebook-index summary').click();
  await page.locator('#palChips [data-gid="software"]').click();
  const groups=await page.locator('#groups .item:visible').evaluateAll(items=>[...new Set(items.map(i=>i.dataset.gid))]);
  assert.ok(groups.length>0&&groups.every(g=>g==='software'));
  await page.locator('#q').fill('DaVinci');
  assert.equal(await page.locator('#palChips [aria-pressed="true"]').count(),0);
  assert.ok(await page.locator('#groups .item:visible').count()>0);
  await page.locator('#q').fill('not-a-real-resource-974xyz');
  assert.match(await page.locator('#restLabel').textContent(),/0 matches/);
  await page.locator('#q').fill('');
  assert.ok(await page.locator('#groups .item:visible').count()>0);
  await page.close();
});

test('film gallery keeps production archives closed until requested',async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await page.route('**/*',r=>r.request().url().startsWith(baseURL)?r.continue():r.abort());
 await page.goto(baseURL+'/portfolio.html');
 assert.equal(await page.locator('.film-tile').count(),7);
 assert.equal(await page.locator('.film-detail-host>section:visible').count(),0);
 await page.getByRole('button',{name:'Behind the film: Scattered',exact:true}).click();
 assert.equal(await page.locator('#scattered').isVisible(),true);
 await page.locator('#scattered .film-notes-close').click();
 assert.equal(await page.locator('.film-detail-host>section:visible').count(),0);
 await page.goto(baseURL+'/portfolio.html#gone');
 assert.equal(await page.locator('#gone').isVisible(),true);
 await page.close();
});

test('contact form preserves messages on failure and confirms successful submission',async()=>{
 const page=await browser.newPage({reducedMotion:'reduce'});
 await page.route('**/*',r=>r.request().url().startsWith(baseURL)?r.continue():r.abort());
 let fail=true;
 await page.route('https://sideways.labmedia.work/api/lab-contact',r=>r.fulfill({status:fail?502:200,contentType:'application/json',body:JSON.stringify(fail?{ok:false,error:'Please try again.'}:{ok:true})}));
 await page.goto(baseURL+'/contact.html');
 assert.equal(await page.getByText('Fair Questions',{exact:true}).count(),0);
 await page.locator('#contactForm [name=name]').fill('Test visitor');
 await page.locator('#contactForm [name=email]').fill('test@example.com');
 await page.locator('#contactForm [name=message]').fill('A test message');
 await page.locator('#contactForm button[type=submit]').click();
 await page.waitForFunction(()=>document.querySelector('#contactForm [role=status]').textContent==='Please try again.');
 assert.equal(await page.locator('#contactForm textarea').inputValue(),'A test message');
 fail=false;await page.locator('#contactForm button[type=submit]').click();
 await page.waitForFunction(()=>document.querySelector('#contactForm [role=status]').textContent==='Message sent. Thank you.');
 assert.equal(await page.locator('#contactForm textarea').inputValue(),'');
 await page.close();
});

test('homepage directory opens all five tools without scripts', async () => {
  const page = await browser.newPage({javaScriptEnabled:false, viewport:{width:320,height:740}});
  await page.goto(baseURL);
  for (const file of ['sun','ideas','droneweather','skybound','assistant']) {
    const link = page.locator('#plainDirectory a[href^="'+file+'.html"]');
    assert.equal(await link.isVisible(), true);
    await link.click();
    assert.equal(new URL(page.url()).pathname, '/'+file+'.html');
    await page.goBack();
  }
  assert.equal(await page.locator('video:visible,canvas:visible').count(),0);
  await page.close();
});

test('mobile tiles expand real tools inside the directory and Back restores the picker', async () => {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try {
    await page.route('**/*',r=>r.request().url().startsWith(baseURL)?r.continue():r.abort());
    await page.goto(baseURL+'/#directory');
    for (const [tile,control] of [['sky','#timeSlider'],['story','#roll'],['wind','#wxWind'],['route','#flight-path'],['search','#assistantInput']]) {
      const link=page.locator('.instrument-link.'+tile);
      await link.tap();
      assert.equal(new URL(page.url()).pathname,'/directory/index.html');
      if(tile==='story'){
        const magnet=page.locator('.story-magnets button').first();
        await page.locator('.story-board [data-roll]:enabled').waitFor();
        await magnet.tap();
        const held=await magnet.textContent();
        await page.locator('.story-board [data-roll]').tap();
        assert.equal(await magnet.textContent(),held);
        assert.equal(await page.locator('.tool-tray').isVisible(),false);
      }else await page.frameLocator('.tool-tray iframe').locator(control).waitFor();
      await page.goBack();
      await page.locator('.tool-tray').waitFor({state:'hidden'});
      await page.waitForFunction(key=>document.activeElement.matches('.instrument-link.'+key),tile,{timeout:2500});
    }
  } finally {await page.close();}
});

test('mobile wind tile stretches into the forecast and follows wind from the west', async () => {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try {
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(baseURL)) return route.continue();
      if (url.includes('wind_direction_10m')) return route.fulfill({json:{current:{
        wind_speed_10m:24, wind_direction_10m:270, wind_gusts_10m:28, temperature_2m:55,
        weather_code:0, visibility:16000, precipitation:0, cloud_cover:0, time:'2026-11-19T12:00'
      }}});
      return route.abort();
    });
    await page.addInitScript(() => {
      const animate = Element.prototype.animate;
      Element.prototype.animate = function(frames, options) {
        if (this.id === 'forecastWind') window.windEnd = frames.at(-1).transform;
        return animate.call(this,frames,options);
      };
    });
    await page.goto(baseURL+'/#directory');
    await page.getByRole('link',{name:'Drone weather'}).tap();
    await page.frameLocator('.tool-tray iframe').locator('#wxWind').waitFor();
    const forecast=page.frames().find(f=>f.url().includes('droneweather.html'));
    await forecast.waitForFunction(() => window.windEnd?.includes('translate(66px,0px) rotate(0deg)'));
    assert.match(await forecast.locator('#wxWind').innerText(),/24/);
  } finally { await page.close(); }
});

test('a hashless reload opens on the field and a Films bookmark still lands at the gallery', async () => {
  const page = await browser.newPage({viewport:{width:390,height:844}, reducedMotion:'reduce'});
  try {
    await page.route('**/*', route => route.request().url().startsWith(baseURL) ? route.continue() : route.abort());
    await page.goto(baseURL+'/field.html#films');
    await page.waitForFunction(() => Math.abs(document.querySelector('#films').getBoundingClientRect().top)<2);
    await page.evaluate(() => history.replaceState(null, '', '/field.html'));
    await page.reload();
    await page.waitForFunction(() => scrollY===0 && document.querySelector('#loader').classList.contains('done'));
    assert.equal(await page.locator('.hero-in').evaluate(el=>getComputedStyle(el).opacity), '0');
    await page.locator('.enter-field').click();
    await page.waitForFunction(() => !document.querySelector('.wind-instrument').inert);
    await page.locator('#browseChapters').click();
    await page.locator('#chapters a[href="#films"]').click();
    await page.goBack();
    await page.waitForFunction(() => location.hash==='#wind' && !document.querySelector('.wind-instrument').inert);
  } finally { await page.close(); }
});

test('the phone fridge and onward route work when the 3D renderer is unavailable', async () => {
  const page=await browser.newPage({viewport:{width:320,height:568}, reducedMotion:'reduce'});
  try {
    await page.addInitScript(() => {
      const getContext=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...options){
        return type.includes('webgl') ? null : getContext.call(this,type,...options);
      };
    });
    await page.route('**/*', route => route.request().url().startsWith(baseURL) ? route.continue() : route.abort());
    await page.route('**/spotlight-data.js',route=>route.fulfill({contentType:'text/javascript',body:
      'window.SPOTLIGHT=[{id:"test-screening",date:"2026-08-30",until:"2026-09-02",title:"Weekend screening",venue:"Theater"}];'}));
    await page.goto(baseURL+'/field.html#tools');
    await page.waitForSelector('html.no-world');
    const still=await page.locator('.station-frame').evaluate(frame=>getComputedStyle(frame,'::before').backgroundImage);
    assert.match(still,/story-fridge\.webp/);
    assert.equal((await page.request.get(baseURL+'/pond/img/story-fridge.webp')).status(),200);
    await page.locator('#roll').click();
    await page.locator('#readBrief').click();
    assert.equal(await page.locator('#briefLines dd').count(),10);
    await page.locator('#briefClose').click();
    for(const tab of ['events','book','sun','flight']){
      await page.locator('#stationNext').click();
      assert.equal(await page.locator('#tools').getAttribute('data-instrument'),tab);
      if(tab==='events'){
        await page.locator('[data-day="2026-08-31"]').click();
        await page.locator('#boardLater').click();
        await page.locator('[data-day="2026-09-02"]').click();
        assert.match(await page.locator('#eventName').getAttribute('href'),/events\.html#event-test-screening$/);
        await page.locator('#boardLater').click();
        assert.equal(await page.locator('#eventName').textContent(),'No listings this month');
        await page.locator('#eventNext').click();
        assert.equal(await page.locator('#eventName').textContent(),'Weekend screening');
      }
      if(tab==='flight'){
        assert.equal(await page.locator('#panel-flight nav a').count(),4);
        assert.equal(await page.locator('#flyShot').isDisabled(),true);
      }
    }
    await page.locator('#stationNext').click();
    assert.equal(new URL(page.url()).hash,'#work');
  } finally { await page.close(); }
});

test('closing a film returns to its TV after scrolling away from a bookmarked tool', async () => {
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  try {
    await page.route('**/*', route => route.request().url().startsWith(baseURL) ? route.continue() : route.abort());
    await page.goto(baseURL+'/field.html#tools');
    await page.evaluate(()=>document.querySelector('#films').scrollIntoView());
    await page.waitForFunction(()=>!document.querySelector('.film-frame').inert);
    const galleryY=await page.evaluate(()=>scrollY);
    for(const closeWith of ['button','browser']){
      await page.locator('#filmPlay').click();
      await page.waitForSelector('#filmViewer[open]');
      if(closeWith==='browser') await page.goBack();
      else await page.locator('#filmBack').click();
      await page.waitForFunction(()=>!document.querySelector('#filmViewer').open && !history.state?.labFeature && history.scrollRestoration==='auto');
      assert.equal(await page.evaluate(()=>scrollY),galleryY);
      assert.equal(new URL(page.url()).hash,'#tools');
    }
  } finally {await page.close();}
});

test('scroll visits the shed tools in both directions and resumes after a shortcut', async () => {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  try {
    await page.route('**/*', route => route.request().url().startsWith(baseURL) ? route.continue() : route.abort());
    await page.goto(baseURL+'/field.html#tools');
    const station=page.locator('#tools');
    for(const expected of ['story','events','book','sun','flight','sun','book','events','story']){
      await station.locator('[data-stop="'+expected+'"]').evaluate(mark=>mark.scrollIntoView({behavior:'instant'}));
      await page.waitForFunction(name=>document.querySelector('#tools').dataset.instrument===name,expected);
      assert.equal(await page.locator('#tab-'+expected).getAttribute('aria-selected'),'true');
    }
    await page.locator('#stationNext').click();
    await page.locator('#stationNext').click();
    await page.waitForFunction(()=>document.querySelector('#tools').dataset.instrument==='book');
    const book=station.locator('[data-stop="book"]');
    assert.ok(Math.abs(await book.evaluate(el=>el.getBoundingClientRect().top))<2);
    await station.locator('[data-stop="sun"]').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
    await page.waitForFunction(()=>document.querySelector('#tools').dataset.instrument==='sun');
  } finally {await page.close();}
});

test('one wheel burst stops at the next tool and a short scroll can leave it', async () => {
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  try {
    await page.route('**/*',route=>route.request().url().startsWith(baseURL)?route.continue():route.abort());
    await page.route('**/world.js*',route=>route.abort());
    await page.goto(baseURL+'/field.html#tools');
    await page.waitForFunction(()=>document.querySelector('#loader').classList.contains('done') &&
      Math.abs(document.querySelector('#tools').getBoundingClientRect().top)<2);
    const story=page.locator('[data-stop="story"]');
    await story.waitFor({state:'attached'});
    await page.mouse.move(45,250);
    await page.mouse.wheel(0,4500);
    await page.waitForFunction(()=>Math.abs(document.querySelector('[data-stop="story"]').getBoundingClientRect().top)<2);
    await page.waitForTimeout(300);
    const start=await page.evaluate(()=>scrollY);
    await page.mouse.wheel(0,75);
    await page.waitForTimeout(550);
    const travel=await page.evaluate(()=>scrollY)-start;
    assert.ok(travel>30 && travel<150,'short scroll moved '+travel+'px');
    await page.mouse.wheel(0,4500);
    await page.waitForFunction(()=>Math.abs(document.querySelector('[data-stop="events"]').getBoundingClientRect().top)<2);
    await page.locator('#chapters a[href="#films"]').click();
    await page.waitForFunction(()=>Math.abs(document.querySelector('#films').getBoundingClientRect().top)<3);
  } finally {await page.close();}
});

test('vertical travel and website shortcuts use the same four stops before the pond', async () => {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',isMobile:true,hasTouch:true});
  try {
    await page.route('**/*',route=>route.request().url().startsWith(baseURL)?route.continue():route.abort());
    await page.route('**/world.js*',route=>route.abort());
    await page.goto(baseURL+'/field.html#work');
    await page.waitForSelector('#loader.done',{state:'attached'});
    const cards=['Ballcap Productions','Splitbone','Sweet Babe','Sideways'];
    const positions=await page.locator('#work,.site-stop,#films').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top+scrollY));
    assert.equal(positions.length,6);
    for(const i of [0,1,2,3,2,1,0]){
      await page.evaluate(y=>scrollTo(0,y),positions[i]);
      await page.waitForFunction(name=>document.querySelector('.card.open h3')?.textContent===name,cards[i]);
      assert.equal(await page.locator('.card.open button').getAttribute('tabindex'),'0');
    }
    await page.locator('#next').click();
    await page.waitForFunction(y=>Math.abs(scrollY-y)<2 && document.querySelector(".card.open h3").textContent==="Splitbone",positions[1]);
    await page.locator('.card.open button').click();
    assert.match(await page.locator('#sheet[open]').innerText(),/Splitbone/i);
    await page.locator('#sX').click();
    assert.ok(Math.abs(await page.evaluate(()=>scrollY)-positions[1])<2);
    await page.evaluate(y=>scrollTo(0,y),positions[4]);
    await page.waitForFunction(()=>document.querySelector('.work-frame').inert);
    await page.evaluate(y=>scrollTo(0,y),positions[5]);
    await page.waitForFunction(()=>!document.querySelector('.film-frame').inert);
    assert.ok(await page.locator('#filmPlay').isVisible());
  } finally {await page.close();}
});

test('a phone drag can rest between previews and a fast flick settles at one site', async () => {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  try {
    await page.route('**/*',route=>route.request().url().startsWith(baseURL)?route.continue():route.abort());
    await page.route('**/world.js*',route=>route.abort());
    await page.goto(baseURL+'/field.html#work');
    await page.waitForSelector('#loader.done',{state:'attached'});
    const touch=await page.context().newCDPSession(page);
    async function swipe(direction,fast){
      let y=direction>0?645:180;
      const start=Date.now()/1000,step=fast?.013:.05;
      const send=(type,time)=>touch.send('Input.dispatchTouchEvent',{type,timestamp:start+time,touchPoints:type==='touchEnd'?[]:[{x:185,y}]});
      await send('touchStart',0);
      for(let i=1;i<=6;i++){
        y-=direction*(fast?72:15);
        await send('touchMove',i*step);
      }
      await send('touchEnd',6*step+(fast?.003:.16));
    }
    const initial=await page.evaluate(()=>scrollY);
    await swipe(1,false);
    await page.waitForTimeout(400);
    const distance=await page.evaluate(()=>scrollY)-initial;
    assert.ok(distance>24 && distance<170,'short drag moved '+distance+'px');
    for(const [direction,selector] of [[1,'[data-site="splitbone"]'],[1,'[data-site="sweetbabe"]'],[-1,'[data-site="splitbone"]']]){
      await swipe(direction,true);
      await page.waitForFunction(s=>Math.abs(document.querySelector(s).getBoundingClientRect().top)<3,selector);
      await page.waitForTimeout(400);
      assert.ok(Math.abs(await page.locator(selector).evaluate(el=>el.getBoundingClientRect().top))<3);
    }
  } finally {await page.close();}
});

test('each film has a vertical stop and playback returns to it after rotation', async () => {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  try {
    await page.route('**/*',route=>route.request().url().startsWith(baseURL)?route.continue():route.abort());
    await page.route('**/world.js*',route=>route.abort());
    await page.goto(baseURL+'/field.html#films');
    await page.waitForSelector('#loader.done',{state:'attached'});
    const titles=['Gone','Scattered','Trail Dead','Lookout','It’s a Boy','MOZ Interiors','Anthony Brass'];
    const marks=page.locator('#films,.film-stop');
    assert.equal(await marks.count(),titles.length);
    for(let i=0;i<titles.length;i++){
      if(i)await page.locator('#filmNext').click();
      await page.waitForFunction(title=>document.querySelector('#filmTitle').textContent===title,titles[i]);
      assert.ok(Math.abs(await marks.nth(i).evaluate(el=>el.getBoundingClientRect().top))<2);
    }
    await page.locator('#filmNext').click();
    await page.waitForFunction(()=>location.hash==='#make');
    await marks.nth(3).evaluate(el=>el.scrollIntoView());
    await page.waitForFunction(()=>document.querySelector('#filmTitle').textContent==='Lookout');
    await page.locator('#filmPlay').click();
    await page.waitForSelector('#filmViewer[open]');
    await page.setViewportSize({width:844,height:390});
    assert.equal(await page.locator('#featureTitle').textContent(),'Lookout');
    await page.goBack();
    await page.waitForFunction(()=>!document.querySelector('#filmViewer').open &&
      Math.abs(document.querySelector('[data-film="lookout"]').getBoundingClientRect().top)<2);
    assert.equal(await page.locator('#filmTitle').textContent(),'Lookout');
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(()=>document.querySelector('#filmTitle').textContent==='Trail Dead');
  } finally {await page.close();}
});

test('the gallery camera faces every glass and retraces a paused swim',async()=>{
  const page=await browser.newPage();
  try{
    await page.route('**/*',route=>route.request().url().startsWith(baseURL)?route.continue():route.abort());
    await page.route('**/world.js*',route=>route.abort());
    await page.goto(baseURL+'/field.html');
    const result=await page.evaluate(async()=>{
      const T=await import('three');
      const {createFilmStations}=await import('/pond/film-stations.js');
      const stations=createFilmStations(new T.Scene(),()=>-2,false),eye=new T.Vector3(),look=new T.Vector3();
      function pose(p){
        stations.setTravel(p);stations.cameraPose(390/844,62,eye,look);
        return eye.toArray().concat(look.toArray());
      }
      const alignment=stations.sets.map((set,i)=>{
        pose(i);return eye.clone().sub(set.faceCenter).normalize().dot(set.faceNormal);
      });
      const halfway=pose(2.5);pose(3);const back=pose(2.5),earlier=pose(2.25);
      return {alignment,halfway,back,earlier};
    });
    assert.ok(result.alignment.every(dot=>dot>.9999));
    assert.deepEqual(result.halfway,result.back);
    assert.notDeepEqual(result.halfway,result.earlier);
  }finally{await page.close();}
});

test('the contact heading clears the fixed header at the bottom of a short phone', async () => {
  const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  try{
    await page.route('**/*',route=>route.request().url().startsWith(baseURL)?route.continue():route.abort());
    await page.route('**/world.js*',route=>route.abort());
    await page.goto(baseURL+'/field.html#make');
    await page.waitForFunction(()=>document.querySelector('#loader').classList.contains('done'));
    await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
    await page.waitForFunction(()=>document.querySelector('#chapterName').textContent==='Contact');
    const bounds=await page.evaluate(()=>({
      heading:document.querySelector('#mk').getBoundingClientRect().top,
      header:document.querySelector('.hud').getBoundingClientRect().bottom,
      footer:document.querySelector('.foot').getBoundingClientRect().bottom,
      viewport:innerHeight
    }));
    assert.ok(bounds.heading>=bounds.header);
    assert.ok(Math.abs(bounds.viewport-bounds.footer)<2);
  }finally{await page.close();}
});

test('portrait field hub supports keyboard travel and a working pilot guide without WebGL', async () => {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });
  try {
    await page.route('**/world.js*', route => route.abort());
    await page.goto(baseURL+'/field.html');
    await page.locator('html.no-world #fieldHub.mapped').waitFor();
    await page.locator('#loader.done').waitFor({ state: 'attached' });
    const links = page.locator('#fieldHub a');
    const boxes = await links.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()));
    assert.equal(boxes.length, 4);
    for (const [i, box] of boxes.entries()) {
      assert.ok(box.height >= 44 && box.left >= 0 && box.right <= 320 && box.top >= 0 && box.bottom <= 568);
      for (const other of boxes.slice(i + 1)) {
        assert.ok(box.right <= other.left || other.right <= box.left || box.bottom <= other.top || other.bottom <= box.top);
      }
    }
    await links.filter({ hasText: /drone school/i }).focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('#tools').dataset.instrument === 'flight');
    await page.locator('#guideView').click();
    await page.locator('#guideNext').click();
    assert.equal(await page.locator('#guideLink').getAttribute('href'), 'skybound.html#watch-learn');
    await page.goBack();
    await page.waitForFunction(() => window.scrollY < 2);
  } finally {
    await page.close();
  }
});

test('a mobile shed arrival gives the fridge a usable scroll hold', async t => {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{
    await page.goto(baseURL+'/field.html');
    await page.waitForFunction(()=>window.LabWorld || document.documentElement.classList.contains('no-world'));
    if(!await page.evaluate(()=>Boolean(window.LabWorld))){t.skip('Requires a WebGL camera');return;}
    await page.locator('#fieldHub a[href="#tools"]').tap();
    await page.waitForFunction(()=>Math.abs(document.querySelector('[data-stop=story]').getBoundingClientRect().top)<2);
    await page.waitForSelector('#tools.surface-ready[data-instrument=story]');
    const magnet=page.locator('#wordButtons button').first();
    await magnet.tap();
    assert.equal(await magnet.getAttribute('aria-pressed'),'true');
    await page.evaluate(()=>scrollBy({top:innerHeight*.6,behavior:'instant'}));
    await page.waitForFunction(()=>document.querySelector('[data-stop=story]').getBoundingClientRect().top<-innerHeight*.55);
    assert.equal(await page.locator('#tools').getAttribute('data-instrument'),'story');
    assert.equal(await magnet.getAttribute('aria-pressed'),'true');
    await page.locator('#readBrief').tap();
    await page.waitForSelector('#briefSheet[open]');
  }finally{await page.close();}
});

test('mobile homepage leads with the websites and working tools', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    await page.goto(baseURL + '/');
    const sections = await page.locator('main > section').evaluateAll(items => items.map(item => item.id));
    assert.deepEqual(sections.slice(0, 3), ['open', 'sites', 'tools']);
    assert.ok(sections.indexOf('films') > sections.indexOf('tools'));
    assert.deepEqual(await page.locator('[data-site]').evaluateAll(items => items.map(item => item.dataset.site)),
      ['sweetbabe', 'ballcap', 'sideways', 'splitbone']);
    assert.match(await page.locator('.case-ballcap .case-copy').innerText(), /short films/i);
    await page.locator('.site-picker summary').tap();
    assert.match(await page.locator('[data-site="ballcap"]').innerText(), /short films/i);
    assert.equal(await page.locator('#tools a').count(), 5);
  } finally {
    await page.close();
  }
});

test('all three selected films open in place and return to their row', async () => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  try {
    await page.goto(baseURL + '/#films');
    const rows = page.locator('#film-list [data-film]');
    await rows.first().waitFor();
    assert.deepEqual(await rows.evaluateAll(items => items.map(item => item.dataset.film)), ['moz', 'brass', 'lejuice']);
    for (const id of ['moz', 'brass', 'lejuice']) {
      await page.locator('[data-film="' + id + '"]').click();
      assert.equal(await page.locator('#viewer[open] video').getAttribute('src'), '/pond/film-full/' + id + '.mp4');
      await page.keyboard.press('Escape');
      await page.waitForFunction(id => document.activeElement.dataset.film === id, id);
    }
  } finally {
    await page.close();
  }
});

test('the four exhibits respond directly and each site has two recorded details', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    await page.goto(baseURL);
    await page.getByRole('link', {name: 'View websites'}).click();
    const record = page.locator('.record');
    await record.press('ArrowRight');
    assert.equal(await record.evaluate(el => el.style.getPropertyValue('--turn')), '18deg');
    await page.locator('.wipe-control').press('ArrowRight');
    assert.equal(await page.locator('.wipe-control').inputValue(), '29');
    await page.locator('[data-category="story"]').click();
    await page.locator('.next-art').click();
    assert.equal(await page.locator('.animation-cel figcaption').textContent(), 'Ghost Drive');
    await page.locator('.station.desk').click();
    const stationVisit = page.locator('#station-visit');
    assert.equal(await stationVisit.locator('h4').textContent(), 'Mixing & mastering');
    assert.equal(await stationVisit.getByRole('link', {name:'Get a studio quote'}).getAttribute('href'), 'https://splitbone-room.labmedia.work/#l-book');
    await stationVisit.getByRole('button', {name:'Back to room'}).click();
    await page.emulateMedia({reducedMotion:'reduce'});
    for (const key of ['sweetbabe','ballcap','sideways','splitbone']) {
      const trigger = page.locator('[data-demo="'+key+'"]');
      await trigger.click();
      const clip = page.locator('#feature-viewer video');
      assert.equal(await clip.getAttribute('src'), '/edition/site-tour/'+key+'-1.mp4');
      assert.ok(await clip.evaluate(v=>v.paused));
      await page.locator('[data-shot="1"]').click();
      assert.equal(await clip.getAttribute('src'), '/edition/site-tour/'+key+'-2.mp4');
      await page.locator('#close-demo').click();
      await page.waitForFunction(() => !document.querySelector('#feature-viewer video').hasAttribute('src'));
    }
  } finally { await page.close(); }
});

test('the homepage displays the LaB beaker and links directly to projects with motion reduced', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  try {
    await page.goto(baseURL);
    const mark = page.locator('#open .still-title img');
    await mark.evaluate(img => img.decode());
    assert.ok(await mark.isVisible());
    assert.equal(await mark.getAttribute('src'), '/images/WhiteBeakerLogo.png');
    assert.equal(await page.locator('#openGL').isVisible(), false);
    await page.getByRole('link', { name: 'View websites' }).click();
    assert.ok(await page.getByRole('heading', { name: 'Selected sites.' }).isVisible());
    assert.equal(await page.locator('#sites > .projects-head:first-child').count(), 1);
    await page.locator('.case-sweetbabe .case-open').click();
    assert.ok(await page.locator('#viewer[open]').isVisible());
  } finally {
    await page.close();
  }
});

test('pulling the filmed title drains on early release and refreshes after a full pull', async () => {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try {
    await page.goto(baseURL);
    await page.waitForSelector('#open.has-frame');
    const input = await page.context().newCDPSession(page);
    const touch = (type,y) => input.send('Input.dispatchTouchEvent',{
      type, touchPoints:y ? [{x:120,y}] : []
    });
    const cue = page.locator('#pull-status');
    for (const distance of [50,145]) {
      await touch('touchStart',240);
      for (let d=10;d<=distance;d+=5) await touch('touchMove',240+d);
      if (distance === 50) {
        assert.equal(await cue.textContent(),'Pull to refresh');
        await touch('touchEnd');
        assert.equal(await cue.textContent(),'');
      } else {
        assert.equal(await cue.textContent(),'Release to refresh');
        assert.equal(await page.locator('.open-slug').isVisible(),false);
        await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),touch('touchEnd')]);
        assert.equal(await page.evaluate(()=>performance.getEntriesByType('navigation')[0].type),'reload');
      }
    }
  } finally {await page.close();}
});

test('the mobile intro leads into three reversible project handoffs and ends with the film credit', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    await page.goto(baseURL);
    await page.waitForSelector('#open.has-frame');
    const run = page.locator('.work-run.with-camera');
    await run.waitFor();
    await page.evaluate(() => {
      const travel = document.querySelector('#open').offsetHeight - document.querySelector('.pin').offsetHeight;
      scrollTo(0, travel * .38);
    });
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.studio-intro')).opacity) > .99);
    assert.match(await page.locator('.studio-intro').innerText(), /I’m Bobby/);
    const panels = run.locator('.work-panel');
    const stops = await run.locator('.site-case').evaluateAll(chapters => {
      const mast = document.querySelector('.mast').offsetHeight;
      const halfway = document.querySelector('.work-panel').offsetHeight * .43;
      return chapters.map(ch => ch.getBoundingClientRect().top + scrollY - mast - halfway);
    });
    const shapes = ['', 'url(', 'polygon(', 'polygon('];
    let firstSplit;
    for (const i of [1, 2, 3, 2]) {
      await page.evaluate(y => scrollTo(0, y), stops[i]);
      await page.waitForFunction(({ i, shape }) =>
        getComputedStyle(document.querySelectorAll('.work-panel')[i]).clipPath.startsWith(shape), { i, shape: shapes[i] });
      const panelTop = await panels.nth(i).evaluate(el => el.getBoundingClientRect().top);
      const headerBottom = await page.locator('.mast').evaluate(el => el.getBoundingClientRect().bottom);
      assert.ok(Math.abs(panelTop-headerBottom)<2, 'incoming project stays pinned during the reveal');
      if (i === 2) {
        const mask = await panels.nth(i).evaluate(el => getComputedStyle(el).clipPath);
        if (firstSplit) assert.equal(mask, firstSplit);
        firstSplit = mask;
      }
    }
    assert.equal(await page.locator('main > #films + #contact:last-of-type').count(), 1);
    assert.equal(await page.locator('footer > a:last-child').getAttribute('href'), 'https://bcp.labmedia.work/');
    await page.setViewportSize({ width: 320, height: 568 });
    await page.evaluate(() => {
      const travel = document.querySelector('#open').offsetHeight - document.querySelector('.pin').offsetHeight;
      scrollTo(0, travel * .70);
    });
    await page.waitForFunction(() => {
      const title = document.querySelector('#sites-heading');
      const rect = title.getBoundingClientRect();
      return Number(getComputedStyle(title).opacity) === 1 && rect.width > 200 && rect.right <= innerWidth;
    });
  } finally { await page.close(); }
});

test('the Ballcap footer link opens from its mark or name and Back restores the homepage', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const cutStarted = [];
  await page.exposeFunction('trackBallcapCut', () => cutStarted.push(true));
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('.ballcap-cut')) {
        window.trackBallcapCut();
      }
    }).observe(document, { childList: true, subtree: true });
  });
  const destination = 'https://bcp.labmedia.work/';
  await page.route(destination, route => route.fulfill({ contentType: 'text/html', body: '<title>Ballcap</title>' }));
  try {
    await page.goto(baseURL);
    for (const [target, reducedMotion] of [['.bp-mark', 'no-preference'], ['strong', 'reduce']]) {
      await page.emulateMedia({ reducedMotion });
      cutStarted.length = 0;
      await Promise.all([
        page.waitForURL(destination),
        page.locator('.film-credit ' + target).tap(),
      ]);
      assert.equal(cutStarted.length > 0, reducedMotion === 'no-preference');
      await page.goBack();
      assert.equal(await page.locator('.ballcap-cut').count(), 0);
      assert.equal(await page.locator('.film-credit').getAttribute('href'), destination);
    }
  } finally { await page.close(); }
});

test('the Ballcap arrival settles into the filmed title and only plays on the return link', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
  await page.addInitScript(() => {
    window.sawBeakerArrival = false;
    new MutationObserver(records => {
      if (records.some(r => [...r.addedNodes].some(n => n.classList?.contains('beaker-arrival'))))
        window.sawBeakerArrival = true;
    }).observe(document, {childList:true, subtree:true});
  });
  try {
    await page.goto(baseURL + '/#from-ballcap');
    await page.waitForSelector('#open.has-frame');
    assert.ok(await page.evaluate(() => window.sawBeakerArrival));
    await page.waitForSelector('.beaker-arrival', {state:'detached'});
    assert.equal(new URL(page.url()).hash, '');
    await page.reload();
    assert.equal(await page.evaluate(() => window.sawBeakerArrival), false);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(baseURL + '/?still#from-ballcap');
    assert.equal(await page.evaluate(() => window.sawBeakerArrival), false);
    assert.ok(await page.locator('.still-title').isVisible());
  } finally {await page.close();}
});

test('the phone comparison switches project cameras in place and respects reduced motion', async () => {
  const page = await browser.newPage({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true });
  try {
    await page.goto(baseURL + '/?motion=fly#sites');
    const headingMenu = page.locator('.projects-head .motion-compare');
    assert.equal(await headingMenu.inputValue(), 'fly');
    const panel = page.locator('.case-ballcap .work-panel');
    await page.evaluate(() => {
      const caseTop = document.querySelector('.case-ballcap').getBoundingClientRect().top + scrollY;
      scrollTo(0, caseTop - document.querySelector('.mast').offsetHeight - .925*document.querySelector('.work-panel').offsetHeight);
    });
    await page.waitForFunction(() => document.querySelector('.case-ballcap .work-panel').style.transform.includes('rotate('));
    const oldY = await page.evaluate(()=>scrollY);
    await page.locator('.case-ballcap select').evaluate(el => {
      el.value='side';
      el.dispatchEvent(new Event('change', {bubbles:true}));
    });
    assert.equal(await headingMenu.inputValue(),'side');
    assert.equal(new URL(page.url()).searchParams.get('motion'),'side');
    assert.ok(Math.abs(await page.evaluate(()=>scrollY)-oldY)<2);
    assert.match(await panel.evaluate(el=>el.style.transform),/rotateY/);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>!document.querySelector('.work-run.with-camera'));
    assert.equal(await panel.evaluate(el=>el.style.transform),'');
    await page.goto(baseURL);
    assert.equal(await page.locator('.motion-compare').count(),0);
  } finally { await page.close(); }
});

test('the Ballcap story returns to the open project index after a fresh scroll at the end', async () => {
  const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  try {
    await page.goto(baseURL+'/crossing/index.html#story');
    assert.equal(await page.locator('.cross').getAttribute('src'),null);
    assert.equal(await page.locator('#story .interaction video').count(),1);
    await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
    await page.waitForTimeout(350);
    assert.equal(new URL(page.url()).hash,'#story');
    await page.mouse.wheel(0,180);
    await page.waitForURL(baseURL+'/#site-index');
    assert.ok(await page.locator('#site-index[open]').isVisible());
    assert.equal(await page.locator('#site-index .project').count(),4);
    await page.goBack();
    assert.match(page.url(),/crossing\/index\.html#story$/);
  } finally {await page.close();}
});

test('the studio preview crosses a stationary record and returns to the same camera frame', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    await page.goto(baseURL + '/?motion=studio', { waitUntil: 'domcontentloaded' });
    const camera = page.locator('.studio-crossing');
    await camera.waitFor({ state: 'attached' });
    const record = page.locator('.record');
    const ballcap = page.locator('.case-ballcap');
    async function scrollCrossing(progress) {
      await ballcap.evaluate((el, t) => {
        const mast = document.querySelector('.mast').offsetHeight;
        const overlap = parseFloat(getComputedStyle(el).getPropertyValue('--overlap'));
        window.scrollBy({top: el.getBoundingClientRect().top - mast - (1-t)*overlap, behavior: 'instant'});
      }, progress);
    }
    await scrollCrossing(-.1);
    await record.tap();
    const recordSize = await record.boundingBox();
    async function middleFrame() {
      await scrollCrossing(.47);
      // A partial alpha here would expose Sweet Babe's title through the set.
      await page.waitForFunction(() => {
        const canvas = document.querySelector('.studio-crossing');
        return canvas.getContext('2d').getImageData(canvas.width/2, canvas.height/2, 1, 1).data[3] === 255
          && document.querySelector('.case-ballcap .work-panel').style.opacity === '0';
      });
      return camera.evaluate(c => c.toDataURL());
    }
    const middle = await middleFrame();
    assert.deepEqual(await record.boundingBox(), recordSize);
    await scrollCrossing(1);
    const slider = ballcap.getByRole('slider');
    await slider.focus();
    await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(), '29');
    // Wait for the camera to paint the actual return frame after the scroll.
    await scrollCrossing(.47);
    await page.waitForFunction(expected =>
      document.querySelector('.studio-crossing').toDataURL() === expected, middle);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await camera.waitFor({ state: 'hidden' });
    assert.equal(await page.locator('.work-run.with-camera').count(), 0);
  } finally {
    await page.close();
  }
});
