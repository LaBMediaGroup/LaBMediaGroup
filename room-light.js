const portrait = document.querySelector('#portrait');
const setupButtons = document.querySelectorAll('[data-fill]');
const setups = {
  off: {
    image: 'interview-key', alt: portrait.alt,
    look: document.querySelector('#look').textContent,
    placement: document.querySelector('#placement').textContent,
    description: document.querySelector('#layout-desc').textContent
  },
  on: {
    image: 'interview-fill',
    alt: 'Same seated interview with more detail in the shadow cheek on screen-right.',
    look: 'Compare the far eye and cheek. More detail should be visible there while the lit cheek keeps the same exposure.',
    placement: 'Keep the LiteMat and camera exposure fixed. Aim the GVM into a white wall or white board on camera-right. In CCT mode, match the LiteMat’s color, then turn the left BRG dial down. Bring it up slowly until the far eye reads and the cheek still has shadow.',
    description: 'The LiteMat stays camera-left. On camera-right the GVM points at a white surface that reflects light back toward the face.'
  }
};
const takes = [...document.querySelectorAll('.slots img')];
const compare = document.querySelector('#compare');
const example = document.querySelector('#example');
let personal = false;
function showFrame() {
  const mode = document.querySelector('[data-fill][aria-pressed="true"]').dataset.fill;
  const take = takes[mode === 'on' ? 1 : 0];
  portrait.src = personal ? take.src : '/edition/light-study/' + setups[mode].image + '.webp';
  portrait.alt = personal ? take.alt : setups[mode].alt;
  document.querySelector('figcaption').textContent = personal ? 'Your camera view' : 'Illustrative camera view';
  example.hidden = !personal;
}
function syncTakes() {
  compare.hidden = takes.some(take => take.hidden);
  if (compare.hidden && personal) {
    personal = false;
    showFrame();
  } else if (personal) showFrame();
}
compare.addEventListener('click', () => {
  personal = true;
  showFrame();
  document.querySelector('[data-fill][aria-pressed="true"]').focus({preventScroll:true});
  portrait.scrollIntoView({block:'start'});
});
example.addEventListener('click', () => {
  personal = false;
  showFrame();
  document.querySelector('[data-fill][aria-pressed="true"]').focus();
});
for (const button of setupButtons) {
  button.addEventListener('click', () => {
    const setup = setups[button.dataset.fill];
    for (const item of setupButtons) item.setAttribute('aria-pressed', String(item === button));
    showFrame();
    document.querySelector('#look').textContent = setup.look;
    document.querySelector('#placement').textContent = setup.placement;
    document.querySelector('#layout-desc').textContent = setup.description;
    document.querySelector('#bounce').toggleAttribute('hidden', button.dataset.fill === 'off');
  });
}
for (const input of document.querySelectorAll('[data-take]')) {
  const preview = input.parentElement.querySelector('img');
  let current = null;
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const previous = current;
    current = url;
    if (previous) URL.revokeObjectURL(previous);
    const image = new Image();
    image.src = url;
    const status = document.querySelector('#photo-status');
    try {
      await image.decode();
      if (current !== url) return;
      preview.src = url;
      preview.hidden = false;
      syncTakes();
      status.textContent = '';
    } catch {
      if (current !== url) return;
      URL.revokeObjectURL(url);
      current = null;
      input.value = '';
      preview.removeAttribute('src');
      preview.hidden = true;
      syncTakes();
      status.textContent = 'This browser could not open that photo. Try a JPEG, PNG or screenshot.';
    }
  });
}
