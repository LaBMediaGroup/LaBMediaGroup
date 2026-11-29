(() => {
  const form = document.querySelector('#contactForm');
  if (!form?.dataset.endpoint) return;

  const paths = {
    Website: {
      icon: 'M3 5h18v14H3z M3 9h18 M6 7h1',
      prompt: 'What should this site help people do?',
      fields: ['Is there a site to look at?', 'What needs to work better?']
    },
    Video: {
      icon: 'M3 6h12v12H3z M15 10l6-3v10l-6-3z',
      prompt: 'What story do you want to tell?',
      fields: ['Where will people watch it?', 'What footage or locations do you have?']
    },
    Tool: {
      icon: 'M3 7h7m5 0h6M3 17h12m4 0h2 M10 4v6h5V4z M15 14v6h4v-6z',
      prompt: 'What job should the tool make easier?',
      fields: ['Who will use it?', 'What do they use today?']
    },
    'Something else': {
      icon: 'M4 20l5-1 11-11-4-4L5 15z M13 7l4 4',
      prompt: 'What do you have in mind?',
      fields: ['Who is it for?', 'Is there a date you’re working toward?']
    }
  };
  const body = form.querySelector('.inquiry-body');
  const options = form.querySelector('.type-options');
  const details = form.querySelector('.inquiry-details');
  const prompt = form.querySelector('#brief-prompt');
  const originalPrompt = prompt.textContent;
  const send = form.querySelector('[type=submit]');
  const receipt = form.querySelector('.inquiry-receipt');
  const status = form.querySelector('[role=status]');
  const message = form.elements.message;
  const change = document.createElement('button');
  change.type = 'button';
  change.className = 'type-change';
  change.textContent = 'Change type';
  change.hidden = true;

  const choices = [];
  const drafts = new Map();
  let selected = '';
  const motion = () => !matchMedia('(prefers-reduced-motion:reduce)').matches &&
    !document.documentElement.classList.contains('motion-paused');

  function saveDetails() {
    if (selected) drafts.set(selected,[...details.querySelectorAll('input')].map(input=>input.value));
  }
  function showDetails(type) {
    details.replaceChildren();
    prompt.textContent = type ? paths[type].prompt : originalPrompt;
    if (!type) return;
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = 'Optional details';
    group.append(legend);
    paths[type].fields.forEach((question,i) => {
      const label = document.createElement('label');
      label.textContent = question;
      const input = document.createElement('input');
      input.maxLength = 160;
      input.value = drafts.get(type)?.[i] || '';
      label.append(input);
      group.append(label);
    });
    details.append(group);
    if (motion()) group.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:210,easing:'ease-out'});
  }

  function pick(choice) {
    if (selected) { change.click(); return; }
    const box = options.getBoundingClientRect();
    const origin = choice.getBoundingClientRect();
    // Animate disposable copies so the controls and focus move into place immediately.
    choices.forEach((button,i) => {
      if (button === choice) return;
      if (motion()) {
        const rect = button.getBoundingClientRect();
        const trail = button.cloneNode(true);
        trail.disabled = true;
        trail.setAttribute('aria-hidden','true');
        Object.assign(trail.style,{position:'absolute',pointerEvents:'none',left:(rect.left-box.left)+'px',top:(rect.top-box.top)+'px',width:rect.width+'px'});
        options.append(trail);
        const direction = rect.left < origin.left ? -1 : 1;
        const flight = trail.animate([{opacity:1,transform:'none'},
          {opacity:0,transform:`translate(${direction*(46+11*i)}px,${i%2 ? -19:17}px) rotate(${direction*13}deg)`}],
          {duration:245,easing:'cubic-bezier(.35,.02,.85,.4)',fill:'forwards'});
        flight.finished.then(()=>trail.remove(),()=>trail.remove());
      }
      button.hidden = true;
    });
    selected = choice.textContent;
    choice.setAttribute('aria-pressed','true');
    change.hidden = false;
    showDetails(selected);
    if (motion()) {
      const dock = choice.getBoundingClientRect();
      choice.animate([{transform:`translate(${origin.left-dock.left}px,${origin.top-dock.top}px)`},{transform:'none'}],
        {duration:260,easing:'cubic-bezier(.2,.75,.25,1)'});
    }
  }
  function clearChoice() {
    selected = '';
    choices.forEach(button=>{button.hidden=false;button.setAttribute('aria-pressed','false');});
    change.hidden=true;
    showDetails('');
  }
  for (const name of Object.keys(paths)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'type-choice';
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    const icon = document.createElementNS(svg.namespaceURI,'path');
    icon.setAttribute('d',paths[name].icon);
    svg.append(icon);
    button.append(svg,name);
    button.setAttribute('aria-pressed','false');
    button.addEventListener('click',()=>pick(button));
    options.append(button);
    choices.push(button);
  }
  change.addEventListener('click',()=>{
    const previous = choices.find(button=>button.textContent===selected);
    saveDetails();
    clearChoice();
    previous?.focus({preventScroll:true});
  });
  options.append(change);
  form.hidden=false;
  form.querySelector('.inquiry-restart').addEventListener('click',()=>{
    receipt.hidden=true;
    body.hidden=false;
    status.textContent='';
    choices[0].focus();
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (body.disabled || body.hidden || !form.reportValidity()) return;
    if (!message.value.trim() || !form.elements.name.value.trim()) {
      const field = message.value.trim() ? form.elements.name : message;
      field.setCustomValidity(field === message ? 'Tell Bobby a little about your project.' : 'Add your name.');
      field.reportValidity();
      field.addEventListener('input',()=>field.setCustomValidity(''),{once:true});
      return;
    }
    const fields = Object.fromEntries(new FormData(form));
    if (selected) {
      saveDetails();
      const lines = [selected,fields.message.trim()];
      drafts.get(selected).forEach((answer,i)=>{
        if (answer.trim()) lines.push(paths[selected].fields[i]+'\n'+answer.trim());
      });
      fields.message = lines.join('\n\n');
    }
    body.disabled=true;
    send.disabled=true;
    send.firstElementChild.textContent='Sending…';
    status.textContent='Sending…';
    const failure='Couldn’t send your inquiry. Your answers are still here. Try again or use the email link.';
    try {
      const response=await fetch(form.dataset.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(fields)});
      const result=await response.json().catch(()=>null);
      if (!response.ok || result?.ok !== true) {
        status.textContent=typeof result?.error === 'string' && result.error.trim() ? result.error : failure;
        return;
      }
      form.reset();
      drafts.clear();
      clearChoice();
      body.hidden=true;
      receipt.hidden=false;
      receipt.querySelector('.receipt-copy').textContent='Thanks, '+fields.name.trim()+'. I’ll reply to '+fields.email+'.';
      status.textContent='Message sent. Thank you.';
      receipt.querySelector('h3').focus({preventScroll:true});
      receipt.scrollIntoView({block:'nearest',behavior:'instant'});
      if (motion()) receipt.querySelector('.receipt-mark').animate([
        {opacity:0,transform:'scale(1.4) rotate(-13deg)'},{opacity:1,transform:'scale(.94) rotate(-5deg)'},{transform:'scale(1) rotate(-5deg)'}
      ],{duration:320,easing:'ease-out'});
    } catch {
      status.textContent=failure;
    } finally {
      body.disabled=false;
      send.disabled=false;
      send.firstElementChild.textContent='Send to Bobby';
    }
  });
})();
