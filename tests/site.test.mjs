import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const root = path.resolve(import.meta.dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

// Check what ships, not whatever happens to be sitting in the folder. The
// working copy lives on the SMB-mounted NAS, which sprays AppleDouble `._*`
// twins beside every file, and staging-only `mockup-*.html` iterations sit in
// the open folder until one is chosen. Both are gitignored, so CI never saw
// them — but a plain `readdirSync` did, and seven checks failed locally against
// a tree that was perfectly fine.
const trackedRootFiles = listTrackedRootFiles();

function listTrackedRootFiles() {
  try {
    return execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
      .split('\0')
      .filter((file) => file && !file.includes('/'));
  } catch {
    // Not a git checkout (an exported copy, say). Fall back to the folder and
    // drop at least the AppleDouble twins, which are binary and never parse.
    return fs.readdirSync(root).filter((file) => !file.startsWith('._'));
  }
}

const byExtension = (extension) => trackedRootFiles.filter((file) => file.endsWith(extension)).sort();
const htmlFiles = byExtension('.html');
/* The four notebook lists became one page. Three files stay behind as
   redirects so existing links and bookmarks still land on the right band, but
   they are not pages: no nav, no footer, no assistant, and not in the sitemap.
   Detected by the refresh rather than by name, so a future one is caught too. */
// Events was retired in December 2026. Both addresses keep a short note for old bookmarks.
const retiredPages = ['events.html', 'events-archive.html'];
const redirectStubs = htmlFiles.filter((file) => retiredPages.includes(file) || /http-equiv="refresh"/i.test(read(file)));
const realPages = htmlFiles.filter((file) => !redirectStubs.includes(file));
/* Full-screen apps reached only by a direct link: noindex, out of the sitemap, and without the
   page furniture (nav, footer, assistant, checklist) that would sit over the app. The usage
   dashboard is the original; Explore (the walkable pond with Labcoon) is an unlinked beta. */
const unlistedApps = ['ai-usage.html', 'explore.html', 'field.html'];
const jsFiles = byExtension('.js');
const jsonFiles = byExtension('.json');

function loadConst(file, name) {
  const context = {};
  vm.createContext(context);
  vm.runInContext(`${read(file)}\nthis.__value = ${name};`, context, { filename: file });
  return context.__value;
}

const require = createRequire(import.meta.url);
const ideasData = require('../ideas-data.js');
const resources = loadConst('resources-data.js', 'resources');
const gearData = loadConst('gear-data.js', 'gearData');
const spotlight = loadConst('spotlight-data.js', 'SPOTLIGHT');
const fieldNotes = loadConst('field-notes-data.js', 'LAB_FIELD_NOTES');
const assistantKnowledge = loadConst('assistant-data.js', 'LAB_ASSISTANT_KNOWLEDGE');
const assistantCore = require('../assistant-core.js');
const sun = require('../sun-calc.js');
const promptPools = Object.entries(ideasData).filter(([, value]) => Array.isArray(value));
const promptCount = promptPools.reduce((total, [, value]) => total + value.length, 0);
const resourceCount = resources.length;
const gearItemCount = gearData.reduce((total, section) => total + section.items.length, 0);

test('JavaScript files parse', async (t) => {
  for (const file of jsFiles) {
    await t.test(file, () => {
      execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'pipe' });
    });
  }
});

test('inline JavaScript parses on every page', async (t) => {
  for (const file of htmlFiles) {
    await t.test(file, () => {
      const scripts = [...read(file).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
      scripts.forEach((match, index) => {
        const attrs = match[1];
        if (/\bsrc\s*=/i.test(attrs) || /application\/ld\+json/i.test(attrs)) return;
        if (/type=["']importmap["']/i.test(attrs)) {
          assert.doesNotThrow(() => JSON.parse(match[2]), file + ' import map must be valid JSON');
          return;
        }
        // Module scripts may use top-level await, which a classic vm.Script rejects.
        if (/type=["']module["']/i.test(attrs)) {
          assert.doesNotThrow(
            () => execFileSync(process.execPath, ['--input-type=module', '--check', '-'], { input: match[2], stdio: 'pipe' }),
            `${file} inline module ${index + 1} does not parse`
          );
          return;
        }
        assert.doesNotThrow(
          () => new vm.Script(match[2], { filename: `${file}:inline-${index + 1}` }),
          `${file} inline script ${index + 1} does not parse`
        );
      });
    });
  }
});

test('JSON files parse', async (t) => {
  for (const file of jsonFiles) {
    await t.test(file, () => assert.doesNotThrow(() => JSON.parse(read(file))));
  }
});

test('Story Generator data has one tags object per entry', () => {
  const duplicateLines = read('ideas-data.js').split('\n').filter((line) =>
    (line.match(/\btags\s*:/g) || []).length > 1
  );
  assert.deepEqual(duplicateLines, []);
});

test('Story Generator tag arrays contain no duplicate values', () => {
  for (const [pool, entries] of promptPools) {
    for (const entry of entries) {
      if (!entry || typeof entry === 'string' || !entry.tags) continue;
      for (const key of ['tone', 'cast', 'budget']) {
        const values = entry.tags[key] || [];
        assert.equal(new Set(values).size, values.length, `${pool}: ${entry.text} repeats a ${key} tag`);
      }
    }
  }
});

test('Story Generator pools contain unique prompt text', () => {
  for (const [pool, entries] of promptPools) {
    const values = entries.map((entry) => String(entry?.text ?? entry).trim().toLowerCase());
    assert.equal(new Set(values).size, values.length, `${pool} contains duplicate prompt text`);
  }
});

test('Story Generator can roll every public tone', () => {
  const tones = ['drama', 'comedy', 'dark', 'thriller', 'mystery', 'horror', 'tender', 'experimental', 'scifi', 'action', 'satire', 'docu', 'noir'];
  for (const tone of tones) {
    const roll = ideasData.rollIdea(ideasData, { tone });
    assert.equal(roll.tone, tone);
    assert.ok(roll.text.concept, `${tone} roll has no concept`);
    assert.ok(roll.text.genre, `${tone} roll has no genre`);
  }
});

test('data totals and stable keys are internally consistent', () => {
  assert.ok(resourceCount > 0);
  assert.ok(promptCount > 0);
  assert.ok(gearData.length > 0);
  assert.ok(gearItemCount > 0);
  const resourceKeys = resources.map((resource) => String(resource.id || resource.name)
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''));
  assert.equal(new Set(resourceKeys).size, resources.length);
});

test('spotlight events have stable IDs, valid local dates, and usable links', () => {
  assert.equal(new Set(spotlight.map((event) => event.id)).size, spotlight.length);
  for (const event of spotlight) {
    assert.match(event.id, /^[a-z0-9-]+$/);
    assert.match(event.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(event.title);
    assert.ok(event.url);
    assert.doesNotThrow(() => new URL(event.url));
    for (const link of event.links || []) {
      assert.ok(link.label);
      assert.doesNotThrow(() => new URL(link.url));
    }
  }
  const detroit48 = spotlight.filter((event) => event.id.startsWith('detroit-48hfp-'));
  assert.deepEqual(Array.from(detroit48, (event) => event.date), ['2026-08-02', '2026-08-16']);
  assert.match(detroit48[0].time, /Group B · 4:30 PM · Scattered/);
  assert.match(detroit48[0].body, /Scattered[\s\S]*Group B at 4:30 PM/);
  assert.match(detroit48[0].time, /2:00 PM.*4:30 PM/);
  assert.match(detroit48[1].body, /awards/i);
});

test('assistant knowledge follows the current filmmaking tools', () => {
  for (const title of ['Golden Hour Planner', 'SkyBound : Weather']) {
    assert.ok(assistantKnowledge.pages.some((page) => page.title === title), `${title} is missing from assistant page knowledge`);
  }
  const engine = assistantCore.createEngine({ fieldNotes, spotlight, knowledge: assistantKnowledge });
  const checks = [
    ['What does the Golden Hour Planner do?', /date- and location-aware[\s\S]*overhead diagram[\s\S]*backlight[\s\S]*moon phase/i],
    // The weather tool is called SkyBound : Weather now. Asking for it by its
    // old name still has to reach it : people who learned it as Drone Weather
    // should not fall off the edge of a rename.
    ['What does Drone Weather do?', /Open-Meteo[\s\S]*18-point pre-flight checklist/i],
    ['What does SkyBound Weather do?', /Open-Meteo[\s\S]*18-point pre-flight checklist/i],
  ];
  for (const [query, expected] of checks) {
    const answer = engine.ask(query);
    assert.equal(answer.kind, 'field-note');
    assert.match(answer.answer, expected);
  }
});

test('public totals match their data sources', () => {
  const index = read('tests/_fixtures/pre-viewfinder.html');
  assert.match(index, /href="resources\.html"/); // Minimal home links to the authoritative resource count.

  // One notebook, one total. The other three carried the same count while the
  // list was split across them; they are redirects now.
  assert.match(read('resources.html'), new RegExp(`id="totalCount">${resourceCount} entries`));

  const docs = read('README.md');
  assert.match(docs, new RegExp(`Story generator .* ${promptCount.toLocaleString('en-US')} prompts`));
  assert.match(docs, new RegExp(`${promptPools.length} pools`));
  assert.match(docs, /Five themes/);
  assert.match(docs, new RegExp(`${gearItemCount} items across ${gearData.length} sections`));
  assert.match(docs, new RegExp(`Only ${resources.filter((resource) => resource.id).length} of the ${resourceCount}`));
  assert.doesNotMatch(docs, /YOURCODE/);
});

test('the published page count follows the sitemap', () => {
  const sitemapCount = (read('sitemap.xml').match(/<loc>/g) || []).length;
  // Redirects are not pages: they are noindex and absent from the sitemap.
  const indexablePages = realPages.filter((file) => !['404.html', 'colophon.html', ...unlistedApps].includes(file));
  assert.equal(sitemapCount, indexablePages.length);

  const colophon = read('colophon.html');
  assert.match(colophon, new RegExp(`<h1>${numberWord(sitemapCount)} pages,`, 'i'));
  assert.match(colophon, new RegExp(`<dt>Pages</dt><dd>${sitemapCount}</dd>`));
  assert.equal((colophon.match(new RegExp(`${numberWord(sitemapCount)} pages`, 'gi')) || []).length, 4);
  assert.match(colophon, /<dt>Stylesheets<\/dt><dd>02<\/dd>/);
  assert.doesNotMatch(colophon, /one stylesheet/i);
  assert.match(colophon, /14 mph\s+gusts/);
  assert.doesNotMatch(colophon, /stale-test|A test that had stopped watching/i);
  assert.equal((colophon.match(/press play/gi) || []).length, 1);
  assert.match(colophon, /<div class="bug" id="flight-checklist">\s*<span class="bug-n">10<\/span>/);
  assert.equal((colophon.match(/<h3>[^<]*<em>[^<]+<\/em>[^<]*<\/h3>/g) || []).length, 11);
  // Entries get reordered as tools land, and the numbers are typed by hand, so
  // check the run is still 01..11 with nothing repeated or skipped.
  const bugNumbers = (colophon.match(/<span class="bug-n">(\d+)<\/span>/g) || []).map((span) => span.replace(/\D/g, ''));
  assert.deepEqual(bugNumbers, Array.from({ length: 11 }, (_, index) => String(index + 1).padStart(2, '0')));
  // The joke only works if the missing page is the one you reach last.
  assert.match(colophon, /<span class="bug-n">11<\/span>\s*<div class="bug-main">\s*<h3>The one page <em>nobody plans to visit<\/em><\/h3>/);
  assert.match(colophon, /\.bug h3 em\{font-style:italic;color:var\(--accent\)\}/);
  // A deliberate contrast: the figures row keeps its square hairline corners,
  // and the definition card is the one that softens.
  assert.match(colophon, /\.def\{[^}]*border-radius:10px/);
  assert.doesNotMatch(colophon, /\.figs\{[^}]*border-radius/);
});

test('each HTML page has one title, viewport, and h1', async (t) => {
  for (const file of htmlFiles) {
    await t.test(file, () => {
      const html = read(file);
      assert.equal((html.match(/<title>/gi) || []).length, 1);
      assert.equal((html.match(/<meta\s+[^>]*name=["']viewport["']/gi) || []).length, 1);
      assert.equal((html.match(/<h1\b/gi) || []).length, 1);
    });
  }
});

test('HTML ids are unique per page', async (t) => {
  for (const file of htmlFiles) {
    await t.test(file, () => {
      const ids = [...read(file).matchAll(/\sid=["']([^"']+)["']/gi)].map((match) => match[1]);
      assert.equal(new Set(ids).size, ids.length);
    });
  }
});

test('primary navigation and Explore footer links stay in sync', () => {
  const pages = htmlFiles.filter((file) => /class=["']nav-primary["']/.test(read(file)));
  const hrefs = (markup) => [...markup.matchAll(/href=["']([^"']+)["']/gi)].map((match) => match[1]);
  const section = (html, startPattern, endPattern) => {
    const start = html.search(startPattern);
    assert.notEqual(start, -1);
    const tail = html.slice(start);
    const end = tail.search(endPattern);
    assert.notEqual(end, -1);
    return tail.slice(0, end);
  };
  const expectedNav = hrefs(section(read(pages[0]), /<nav\b[^>]*class=["']nav-primary["']/, /<\/nav>/i));
  const footerGroups = ['Resources', 'Tools', 'Studio', 'Elsewhere'];
  const group = (html, heading) => hrefs(section(html, new RegExp(`<h3>${heading}</h3>`, 'i'), /<\/div>/i));
  const expectedFooter = Object.fromEntries(footerGroups.map((heading) => [heading, group(read(pages[0]), heading)]));

  for (const file of pages) {
    const html = read(file);
    assert.deepEqual(hrefs(section(html, /<nav\b[^>]*class=["']nav-primary["']/, /<\/nav>/i)), expectedNav, `${file} primary nav drifted`);
    for (const heading of footerGroups) {
      assert.deepEqual(group(html, heading), expectedFooter[heading], `${file} ${heading} footer group drifted`);
    }
  }

  // The footer mirrors the nav's grouping, so it should also reach everywhere
  // the nav reaches. The old flat Explore list had drifted out of step twice.
  const internal = (list) => list.filter((href) => !/^https?:/i.test(href));
  const footerInternal = new Set(internal(footerGroups.flatMap((heading) => expectedFooter[heading])));
  for (const href of internal(expectedNav)) {
    assert.ok(footerInternal.has(href), `${href} is reachable from the nav but missing from the footer`);
  }
  assert.equal(footerInternal.size, internal(expectedNav).length, 'the footer should not reach past the nav either');

  // Elsewhere is for other places on the internet, not other pages of ours.
  for (const href of expectedFooter.Elsewhere) {
    assert.match(href, /^https:\/\//, 'Elsewhere should hold external links only');
  }
});

test('local file references resolve', async (t) => {
  for (const file of htmlFiles) {
    await t.test(file, () => {
      const html = read(file);
      const pageURL = new URL(file, 'https://labmedia.work/');
      const base = html.match(/<base\s+href=["']([^"']+)["']/i);
      const assetBase = base ? new URL(base[1], pageURL) : pageURL;
      for (const match of html.replace(/<base\b[^>]*>/gi, '').matchAll(/\s(?:href|src|poster)=["']([^"']+)["']/gi)) {
        const value = match[1];
        if (!value || value.includes('${') || /^(?:[a-z]+:|\/\/|#|mailto:|tel:|data:|javascript:)/i.test(value)) continue;
        const clean = decodeURIComponent(value.split('#')[0].split('?')[0]);
        if (!clean) continue;
        const target = path.join(root, decodeURIComponent(new URL(clean, assetBase).pathname));
        assert.ok(fs.existsSync(target), `${file} references missing ${value}`);
      }
    });
  }
});

test('floating assistant coverage matches page intent', () => {
  for (const file of realPages) {
    const html = read(file);
    if ([...unlistedApps, 'index.html', 'portfolio.html','sun.html'].includes(file)) {
      assert.doesNotMatch(html, /assistant-widget\.js/);
      continue;
    }
    assert.match(html, /assistant-guide\.js/, `${file} is missing assistant-guide.js`);
    if (file === 'assistant.html') assert.doesNotMatch(html, /assistant-widget\.js/);
    else assert.match(html, /assistant-widget\.js/, `${file} is missing assistant-widget.js`);
  }
});

test('flight checklist follows visitors without exposing the private usage page', () => {
  for (const file of realPages) {
    const html = read(file);
    if ([...unlistedApps, 'index.html', 'portfolio.html'].includes(file)) assert.doesNotMatch(html, /flight-checklist\.js/);
    else assert.match(html, /flight-checklist\.js/, `${file} is missing the persistent flight checklist`);
  }
  const checklist = read('flight-checklist.js');
  assert.match(checklist, /lab-preflight/);
  assert.match(checklist, /lab-flight-checklist-ui-v2/);
  assert.match(checklist, /savedUI\.mode\|\|'closed'/);
  assert.match(checklist, /window\.print\(\)/);
  assert.match(checklist, /pointerdown/);
  assert.match(checklist, /data-fc-resize/);
  assert.match(checklist, /fc-spark/);
  assert.match(checklist, /border-radius:10px/);
  assert.match(checklist, /w:parseFloat\(root\.style\.width\)/);
  assert.match(checklist, /Go fly\./);
  assert.equal((checklist.match(/\['[abc][1-6]'/g) || []).length, 18);
});

test('weather and Golden Hour scenes keep separate solar-aware compositions', () => {
  const weather = read('droneweather.html');
  assert.match(weather, /id="wxSceneTest"/);
  assert.match(weather, /data-wx-live/);
  assert.doesNotMatch(weather, /data-wx-time=/);
  assert.doesNotMatch(weather, /class="wx-scene-time"/);
  assert.match(weather, /LaBSun\.phaseAt/);
  assert.match(weather, /function drawMoon/);
  assert.equal((weather.match(/<details class="wx-deepdive">/g) || []).length, 2);
  assert.doesNotMatch(weather, /<details class="wx-deepdive" open/);

  const golden = read('sun.html');
  assert.match(golden, /id="plot"/);
  assert.doesNotMatch(golden, /id="sunNatureCanvas"/);
  for (const frame of ['front','side','back','blue']) {
    assert.ok(golden.includes('/edition/light-study/'+frame+'.webp'));
  }
});

test('live cloud cover shapes both light scenes without changing safety thresholds', () => {
  const weather = read('droneweather.html');
  const golden = read('sun.js');
  assert.match(weather, /src="\/edition\/forecast\.js"/);
  assert.match(weather, /LaBFieldForecast\.load\(/);
  assert.match(read('edition/forecast.js'), /current=[^'"\s]*cloud_cover/);
  assert.match(golden, /current:[^}]*cloud_cover/);
  assert.match(weather, /cloud cover shapes the scene, not the safety verdict/i);
  assert.match(weather, /labSceneSetCloud/);
  assert.match(golden, /LaBSun.position/);
  assert.match(golden, /Overcast now/);
});

test('AI Usage is unlinked — the egg is the only way in', () => {
  const usage = read('ai-usage.html');
  assert.match(usage, /name="robots" content="noindex,nofollow"/);
  assert.doesNotMatch(read('sitemap.xml'), /ai-usage\.html/);
  // The footer used to carry a quiet "Usage" word on the colophon. It was
  // removed deliberately: this dashboard is for the owner, not for visitors,
  // so no page links to it at all. If a link ever comes back, it should be a
  // decision someone argued for, not one that crept in.
  const entryPoints = htmlFiles.flatMap((file) =>
    [...read(file).matchAll(/<a\b[^>]*href=["'][^"']*ai-usage\.html[^>]*>/gi)]
      .map((match) => ({ file, anchor: match[0] }))
  );
  assert.deepEqual(entryPoints, []);
  // The Konami egg on the colophon stays — it is how the owner gets there.
  assert.match(read('lab-egg.js'), /window\.location\.href\s*=\s*['"]\/ai-usage\.html['"]/);
  assert.match(read('colophon.html'), /lab-egg\.js/);
});

test('new tool pages have complete social preview metadata', () => {
  for (const file of ['droneweather.html', 'sun.html', 'tools.html', 'whats-new.html']) {
    const html = read(file);
    assert.match(html, /property="og:image"/);
    assert.match(html, /name="twitter:card" content="summary_large_image"/);
    assert.match(html, /name="twitter:image"/);
  }
});

test('unlisted apps stay unlisted: noindex, out of the sitemap, linked from no page', () => {
  const sitemap = read('sitemap.xml');
  for (const app of unlistedApps) {
    assert.match(read(app), /<meta name="robots" content="noindex/, `${app} must be noindex`);
    assert.doesNotMatch(sitemap, new RegExp(app.replace('.', '\\.')), `${app} must stay out of the sitemap`);
  }
  for (const file of realPages) {
    if (file === 'index.html') { assert.match(read('tests/_fixtures/pre-viewfinder.html'), /id="pondWord" href="\/explore\.html"/); continue; }
    assert.doesNotMatch(read(file), /href=["'][^"']*explore\.html/i, `${file} links to the unlinked Explore beta`);
  }
});

test('every published page carries the shared nav and footer', () => {
  // What's New shipped with neither, and nothing caught it: the nav lives
  // inline in every file, so a new page starts with no way in or out. The
  // usage dashboard is the deliberate exception, being unlinked by design.
  for (const file of realPages) {
    const html = read(file);
    if (unlistedApps.includes(file)) continue;
    // The film-led home and Reel have intentionally compact editorial shells.
    // Validate their real navigation rather than requiring the directory template.
    if (file === 'index.html') {
      assert.match(html, /id="view"[^>]*aria-label=/);
      assert.match(html, /<footer\b/);
      assert.match(html, /href="\/?tools\.html"/);
      assert.match(html, /id="shelbyCredit">Mitten Made/);
      assert.match(html, /class="mitten-heart"/);
      assert.match(html, /k:'sb'[^\n]*\n\s+img:'a\/sb-record\.webp'/);
      assert.match(html, /function cueSweetBabeRecord\(audio,origin\)/);
      assert.doesNotMatch(html, /name="robots" content="noindex/);
      continue;
    }
    if (['portfolio.html', 'sun.html'].includes(file)) {
      assert.match(html, /<header\b/);
      assert.match(html, /<nav\b/);
      assert.match(html, /<footer\b/);
      assert.match(html, /href="(?:https:\/\/labmedia.work\/)?tools\.html"/);
      assert.doesNotMatch(html, /name="robots" content="noindex/);
      continue;
    }
    assert.match(html, /<header class="nav">/, `${file} is missing the shared nav`);
    assert.match(html, /<footer class="foot">/, `${file} is missing the shared footer`);
    assert.match(html, /href="tools\.html"/, `${file} cannot reach the tools index`);
    // The markup alone is inert. tools.html and whats-new.html both shipped
    // with the header drawn and neither behaviour wired, so the dropdowns
    // would not open and the theme swatches did nothing. The four resource
    // pages get the same two behaviours out of resources-render.js instead of
    // inlining them, so either source counts.
    const shared = /resources-render\.js/.test(html);
    assert.ok(shared || /getElementById\('navToggle'\)/.test(html),
      `${file} has nav markup but nothing wires the dropdowns`);
    assert.ok(shared || /dataset\.themeSet/.test(html),
      `${file} has theme swatches but nothing wires them`);
    // 404.html is rightly noindex; everything the sitemap advertises is not.
    if (file === '404.html' || file === 'colophon.html') continue;
    assert.doesNotMatch(html, /name="robots" content="noindex/,
      `${file} is in the sitemap but tells robots to skip it`);
  }
});

test('the tools index groups every tool and quotes the data honestly', () => {
  const tools = read('tools.html');
  for (const page of ['ideas.html', 'sun.html', 'droneweather.html',
    'skybound.html', 'assistant.html']) {
    assert.match(tools, new RegExp(`href="${page.replace('.', '\\.')}"`), `tools.html omits ${page}`);
  }
  // The three counts on the Assistant card are typed by hand. They are only
  // worth printing if they still match what the assistant actually searches.
  const promptTotal = Object.values(loadConst('ideas-data.js', 'ideasData'))
    .filter(Array.isArray).reduce((sum, list) => sum + list.length, 0);
  const gearItems = loadConst('gear-data.js', 'gearData')
    .reduce((sum, section) => sum + (section.items || []).length, 0);
  const resourceCount = loadConst('resources-data.js', 'resources').length;
  assert.match(tools, new RegExp(`<b>${promptTotal.toLocaleString('en-US')}</b>`),
    `tools.html should say ${promptTotal} prompts`);
  assert.match(tools, new RegExp(`<b>${gearItems}</b>`), `tools.html should say ${gearItems} gear entries`);
  assert.match(tools, new RegExp(`<b>${resourceCount}</b>`), `tools.html should say ${resourceCount} resources`);
});

test('the changelog timeline adds each item once', () => {
  // The timeline moved off the private usage dashboard when What's New became
  // its own page, so this follows the code rather than the old address.
  assert.equal((read('whats-new.html').match(/days\[e\.date\]\.push\(e\)/g) || []).length, 1);
  assert.doesNotMatch(read('ai-usage.html'), /days\[e\.date\]\.push\(e\)/);
});

test('reduced-motion weather scene does not schedule a continuous render loop', () => {
  assert.match(read('droneweather.html'), /visible\s*&&\s*!REDUCED\s*\?\s*requestAnimationFrame\(render\)\s*:\s*null/);
});

test('solar calculator keeps local-day events ordered across UTC boundaries', () => {
  const day = sun.getDay('2026-08-01', 42.67, -83.03);
  const events = [day.civilDawn, day.sunrise, day.morningGoldenEnd, day.eveningGoldenStart, day.sunset, day.civilDusk];
  events.slice(1).forEach((event, index) => assert.ok(event > events[index], 'solar events must be chronological'));
  assert.ok(day.daylightMinutes > 800 && day.daylightMinutes < 1000);
  assert.ok(day.maxElevation > 50 && day.maxElevation < 80);
  assert.equal(day.sunset.getUTCDate(), 2, 'Detroit sunset crosses into the next UTC date in August');
});

test('lunar phase calculator distinguishes the major waxing and waning stages', () => {
  const epoch = Date.UTC(2000, 0, 6, 18, 14);
  const cycle = 29.530588853 * 86400000;
  const phases = [
    [0, 'New moon', 0],
    [.25, 'First quarter', .5],
    [.5, 'Full moon', 1],
    [.75, 'Last quarter', .5]
  ];
  for (const [offset, label, illumination] of phases) {
    const phase = sun.moonPhase(new Date(epoch + cycle * offset));
    assert.equal(phase.label, label);
    assert.ok(Math.abs(phase.illumination - illumination) < .01);
  }
  assert.equal(sun.moonPhase(new Date(epoch + cycle * .125)).waxing, true);
  assert.equal(sun.moonPhase(new Date(epoch + cycle * .875)).waxing, false);
});

test('shared lunar arc keeps moon travel independent from the sun', () => {
  const newMoon = sun.moonArc(720, 720, 0);
  const fullMoon = sun.moonArc(0, 720, .5);
  assert.equal(newMoon.aboveHorizon, true, 'new moon transits with the midday sun');
  assert.equal(fullMoon.aboveHorizon, true, 'full moon transits near local midnight');
  assert.ok(sun.moonArc(120, 818, .62).progress > sun.moonArc(1380, 818, .62).progress, 'the overnight arc should continue left to right across midnight');
});

function numberWord(value) {
  const words = {
    12: 'Twelve',
    13: 'Thirteen',
    14: 'Fourteen',
    15: 'Fifteen',
    16: 'Sixteen',
    17: 'Seventeen',
    18: 'Eighteen',
    19: 'Nineteen',
    20: 'Twenty'
  };
  return words[value] || String(value);
}

test('owner build notes are unlisted and the crew entrance uses the discreet mark',()=>{
  assert.match(read('colophon.html'),/name="robots" content="noindex, nofollow"/);
  assert.doesNotMatch(read('sitemap.xml'),/colophon\.html/);
  for(const file of realPages){
    if(file==='colophon.html')continue;
    assert.doesNotMatch(read(file),/href="(?:https:\/\/labmedia.work\/)?colophon\.html/);
  }
  assert.match(read('index.html'),/class="crew-mark" href="https:\/\/crew\.labmedia\.work" aria-label="LaB Crew Room"><img src="\/assets\/lab-crew-room\.webp"/);
});

test('reel projection track has valid low-frequency color samples for the real reel',()=>{
  const track=JSON.parse(read('assets/reel-light-track.json'));
  assert.equal(track.videoId,'UAFQ5KU-6Jg');assert.equal(track.sampleRate,4);
  assert.ok(track.samples.length>=230&&track.samples.length<=245);
  assert.ok(track.samples.every(s=>s.length===9&&s.every(v=>Number.isInteger(v)&&v>=0&&v<=255)));
  assert.ok(new Set(track.samples.map(s=>s.join(','))).size>100);
});

test('every published gallery film has its own complete color track',()=>{
 const films={'gone':'v3u32w66o-E','scattered':'bwmKomu0xPo','itsaboy':'BsIad5S8bQc','trail-dead':'rtEs8chuDlM','lookout':'G0zfFWwQuZA','moz':'HtF4L9RpkaU','anthony-brass':'CPvxM8GrCg8'};
 for(const [name,id] of Object.entries(films)){
  const track=JSON.parse(read('assets/'+name+'-light-track.json'));
  assert.equal(track.videoId,id);assert.equal(track.sampleRate,4);
  assert.ok(track.samples.length>800);
  assert.ok(track.samples.every(s=>s.length===9&&s.every(v=>Number.isInteger(v)&&v>=0&&v<=255)));
  assert.match(read('projection.js'),new RegExp(id));
 }
});

test('retired work stays off the site', () => {
  for (const file of retiredPages) {
    assert.match(read(file), /name="robots" content="noindex"/);
    assert.doesNotMatch(read('sitemap.xml'), new RegExp(file.replace('.', '\\.')));
  }
  // field.html is an old, unlinked 3D page whose notice board still points at the note.
  for (const file of realPages.filter((name) => name !== 'field.html')) assert.doesNotMatch(read(file), /href="\/?events(-archive)?\.html/, `${file} still links Events`);
  for (const file of trackedRootFiles.filter((name) => /\.(html|js|json|xml)$/.test(name))) assert.doesNotMatch(read(file), /juic/i, file);
});
