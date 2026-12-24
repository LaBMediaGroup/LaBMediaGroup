'use strict';
{
const STACKS = {
  'niagara-winter': {title: 'Niagara in Winter', sub: 'Winter ice, mist, and Skylon Tower.'},
  'jdm-cars':       {title: '240SX & Miata',     sub: 'S13 240SX and Mariner Blue NA Miata.'},
};

const stacksEl  = document.querySelector('#stacks');
const stackBar  = document.querySelector('#stack-bar');
const backBtn   = document.querySelector('#back-to-stacks');
const headingEl = document.querySelector('#page-heading');
const subEl     = document.querySelector('#page-sub');
const countEl   = document.querySelector('#page-count');
const gallery   = document.querySelector('#photos');
const allFigs   = [...gallery.querySelectorAll('.photograph')];

const dialog      = document.querySelector('#viewer');
const image       = dialog.querySelector('#viewer-image');
const caption     = dialog.querySelector('#viewer-caption');
const number      = dialog.querySelector('#viewer-count');
const prev        = dialog.querySelector('.previous');
const next        = dialog.querySelector('.next');
const closeButton = dialog.querySelector('.close');

let currentStack = null;
let activeFigs = [];
let activeIdx = 0;
let opener = null;
let frame = 0;

const ratio = f => Number(f.dataset.width) / Number(f.dataset.height);

function arrange() {
  frame = 0;
  if (gallery.hidden || !activeFigs.length) return;
  const w = gallery.clientWidth;
  if (w < 568) { activeFigs.forEach(f => { f.style.width = '100%'; }); return; }
  const gap = parseFloat(getComputedStyle(gallery).columnGap) || 16;
  const target = Math.max(190, Math.min(450, w * 0.25));
  let row = [], sum = 0;
  function finish(last = false) {
    if (!row.length) return;
    const full = (w - gap * (row.length - 1)) / sum;
    const h = last ? Math.min(row.length > 1 ? target * 1.25 : target, full) : Math.min(full, Math.max(target * 1.5, 520));
    let used = 0;
    row.forEach((f, i) => {
      const n = (i === row.length - 1 && !last && h === full)
        ? w - gap * (row.length - 1) - used
        : Math.floor(ratio(f) * h);
      f.style.width = `${Math.max(1, n)}px`;
      used += Math.max(1, n);
    });
    row = []; sum = 0;
  }
  for (const f of activeFigs) {
    const r = ratio(f);
    if (row.length && ((sum + r) * target + gap * row.length > w)) {
      const before = Math.abs(sum * target + gap * (row.length - 1) - w);
      const after = Math.abs((sum + r) * target + gap * row.length - w);
      if (before < after) finish();
    }
    row.push(f); sum += r;
    if (sum * target + gap * (row.length - 1) >= w) finish();
  }
  finish(true);
}

const schedule = () => { if (!frame) frame = requestAnimationFrame(arrange); };
if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(gallery);
else window.addEventListener('resize', schedule);

function openStack(id, pushHash = true) {
  const meta = STACKS[id];
  if (!meta) return showStacks(pushHash);
  currentStack = id;
  stacksEl.hidden = true;
  stackBar.hidden = false;
  gallery.hidden = false;

  activeFigs = [];
  allFigs.forEach(f => {
    const match = f.dataset.stack === id;
    f.hidden = !match;
    if (match) activeFigs.push(f);
  });

  headingEl.innerHTML = `${meta.title}<span>.</span>`;
  subEl.textContent = meta.sub;
  countEl.textContent = `${activeFigs.length} photograph${activeFigs.length === 1 ? '' : 's'}`;
  document.querySelectorAll('[data-switch-stack]').forEach(b => {
    b.setAttribute('aria-selected', String(b.dataset.switchStack === id));
  });
  if (pushHash) history.replaceState(null, '', '#' + id);
  schedule();
  window.scrollTo({top: 0, behavior: 'auto'});
}

function showStacks(pushHash = true) {
  currentStack = null;
  activeFigs = [];
  stacksEl.hidden = false;
  stackBar.hidden = true;
  gallery.hidden = true;
  headingEl.innerHTML = 'Photography<span>.</span>';
  subEl.textContent = 'Photographs by Bobby Baldwin — grouped in stacks.';
  const totalStacks = Object.keys(STACKS).length;
  countEl.textContent = `${totalStacks} stacks · ${allFigs.length} photographs`;
  if (pushHash && location.hash) history.replaceState(null, '', location.pathname);
}

document.querySelectorAll('[data-open-stack]').forEach(btn => {
  btn.addEventListener('click', () => openStack(btn.dataset.openStack));
});
document.querySelectorAll('[data-switch-stack]').forEach(btn => {
  btn.addEventListener('click', () => openStack(btn.dataset.switchStack));
});
backBtn.addEventListener('click', () => {
  const prevId = currentStack;
  showStacks();
  document.querySelector(`[data-open-stack="${prevId}"]`)?.focus({preventScroll: true});
});

// Scoped lightbox per active stack
function showLightbox(i) {
  if (!activeFigs.length) return;
  activeIdx = Math.max(0, Math.min(activeFigs.length - 1, i));
  const f = activeFigs[activeIdx];
  const a = f.querySelector('a'), im = f.querySelector('img');
  image.src = a.href;
  image.alt = im.alt;
  caption.textContent = f.querySelector('.caption').textContent;
  number.textContent = `${activeIdx + 1} / ${activeFigs.length}`;
  prev.disabled = activeIdx === 0;
  next.disabled = activeIdx === activeFigs.length - 1;
}

allFigs.forEach(f => {
  f.querySelector('a').addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !dialog.showModal) return;
    e.preventDefault();
    opener = e.currentTarget;
    const idx = activeFigs.indexOf(f);
    if (idx < 0) return;
    showLightbox(idx);
    dialog.showModal();
    closeButton.focus();
  });
});

prev.addEventListener('click', () => showLightbox(activeIdx - 1));
next.addEventListener('click', () => showLightbox(activeIdx + 1));
closeButton.addEventListener('click', () => dialog.close());
dialog.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft')  { e.preventDefault(); showLightbox(activeIdx - 1); }
  if (e.key === 'ArrowRight') { e.preventDefault(); showLightbox(activeIdx + 1); }
});
dialog.addEventListener('close', () => {
  image.removeAttribute('src');
  opener?.focus({preventScroll: true});
});

window.addEventListener('hashchange', () => {
  const id = location.hash.slice(1);
  if (STACKS[id]) openStack(id, false);
  else showStacks(false);
});

const initId = location.hash.slice(1);
if (STACKS[initId]) openStack(initId, false);
else showStacks(false);
}
