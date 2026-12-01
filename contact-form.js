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
  const dock = form.querySelector('.type-dock');
  const editor = form.querySelector('.inquiry-editor');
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
    const disclosure = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Add a little more detail';
    disclosure.append(summary,group);
    disclosure.open = drafts.get(type)?.some(answer=>answer.trim()) || false;
    details.append(disclosure);

  }

  // Use the same path in both directions, measured against the open arrangement.
  function scatteredPose(rect,box) {
    const x = rect.left+rect.width/2-box.left-box.width/2;
    const y = rect.top+rect.height/2-box.top-box.height/2;
    return {opacity:0,transform:`translate(${x*.70}px,${y*.72}px) scale(.7) rotate(${x<0?-12:12}deg)`};
  }

  function cancelFlights() {
    options.querySelectorAll('.type-trail').forEach(trail=>trail.remove());
    form.getAnimations({subtree:true}).filter(animation=>animation.id==='inquiry-flight')
      .forEach(animation=>animation.cancel());
  }

  function pick(choice) {
    if (selected) { change.click(); return; }
    const box = options.getBoundingClientRect();
    const origin = choice.getBoundingClientRect();
    const positions = choices.map(button => button.getBoundingClientRect());
    cancelFlights();
    choices.forEach((button,i) => {
      if (button === choice) return;
      if (motion()) {
        const rect = positions[i];
        const trail = button.cloneNode(true);
        trail.disabled = true;
        trail.classList.add('type-trail');
        trail.setAttribute('aria-hidden','true');
        Object.assign(trail.style,{left:(rect.left-box.left)+'px',top:(rect.top-box.top)+'px',width:rect.width+'px'});
        options.append(trail);
        const flight = trail.animate([{opacity:1,transform:'none'},scatteredPose(rect,box)],
          {id:'inquiry-flight',duration:355,easing:'cubic-bezier(.4,0,.9,.5)',fill:'forwards'});
        flight.finished.then(()=>trail.remove(),()=>trail.remove());
      }
      button.hidden=true;
    });
    selected=choice.textContent;
    form.classList.add('has-type');
    dock.hidden=change.hidden=false;
    dock.prepend(choice);
    choice.setAttribute('aria-pressed','true');
    choice.focus({preventScroll:true});
    showDetails(selected);
    if (motion()) {
      const target=choice.getBoundingClientRect();
      choice.animate([{transform:`translate(${origin.left-target.left}px,${origin.top-target.top}px) scale(1.07)`},{transform:'none'}],
        {id:'inquiry-flight',duration:420,easing:'cubic-bezier(.2,.78,.23,1)'});
      editor.querySelectorAll('label:not(.contact-trap)').forEach((field,i)=>{
        field.animate([{opacity:0,transform:'translateY(13px) scale(.98)'},{opacity:1,transform:'none'}],
          {id:'inquiry-flight',duration:320,delay:45+i*30,fill:'backwards',easing:'cubic-bezier(.2,.8,.3,1)'});
      });
    }
  }
  function clearChoice() {
    selected = '';
    choices.forEach(button=>{button.hidden=false;button.setAttribute('aria-pressed','false');});
    options.append(...choices);
    form.classList.remove('has-type');
    dock.hidden=change.hidden=true;
    showDetails('');
  }
  for (const name of Object.keys(paths)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'type-choice';
    button.dataset.medium = name.toLowerCase().split(' ')[0];
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    const icon = document.createElementNS(svg.namespaceURI,'path');
    icon.setAttribute('d',paths[name].icon);
    svg.append(icon);
    const skin = document.createElement('span');
    skin.className = 'node-skin';
    skin.append(svg,name);
    button.append(skin);
    button.setAttribute('aria-pressed','false');
    button.addEventListener('click',()=>pick(button));
    options.append(button);
    choices.push(button);
  }
  change.addEventListener('click',()=>{
    const previous = dock.querySelector('.type-choice');
    if (!previous) return;
    saveDetails();
    const animate = motion();
    // On phones the photo grows again and the brief moves below it.
    const moving = animate ? [previous,...form.querySelectorAll(
      '.inquiry-print,.inquiry-scene h2,.inquiry-brief,.inquiry-person,.inquiry-send'
    )] : [];
    const before = moving.map(el=>el.getBoundingClientRect());
    cancelFlights();
    clearChoice();
    previous.focus({preventScroll:true});
    if (!animate) return;

    const after = moving.map(el=>el.getBoundingClientRect());
    const box = options.getBoundingClientRect();
    const homes = choices.map(button=>button.getBoundingClientRect());
    const timing = {id:'inquiry-flight',duration:440,easing:'cubic-bezier(.18,.77,.22,1)'};
    moving.forEach((el,i)=>{
      const from = before[i], to = after[i];
      const dx = from.left-to.left+(from.width-to.width)/2;
      const dy = from.top-to.top+(from.height-to.height)/2;
      el.animate([
        {translate:`${dx}px ${dy}px`,scale:`${from.width/to.width} ${from.height/to.height}`},
        {translate:'0px 0px',scale:'1'}
      ],timing);
    });
    choices.forEach((button,i)=>{
      if (button===previous) return;
      button.animate([scatteredPose(homes[i],box),{opacity:1,transform:'none'}],
        {...timing,duration:360,delay:40+i*22,fill:'backwards'});
    });
  });
  dock.append(change);
  new IntersectionObserver(entries=>{
    form.classList.toggle('in-view',entries.some(entry=>entry.isIntersecting));
  }).observe(form);
  form.hidden=false;
  form.querySelector('.inquiry-restart').addEventListener('click',()=>{
    receipt.hidden=true;
    body.hidden=false;
    status.textContent='';
    choices[0].focus();
  });
  function startToolInquiry() {
    if (body.disabled) return;
    if (!receipt.hidden) form.querySelector('.inquiry-restart').click();
    if (selected === 'Tool') return;
    saveDetails();
    cancelFlights();
    clearChoice();
    pick(choices.find(button=>button.dataset.medium==='tool'));
  }
  const toolLink = document.querySelector('.tool-inquiry');
  toolLink?.addEventListener('click',event=>{
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    startToolInquiry();
    location.hash='contact';
    document.querySelector('#contact').scrollIntoView({block:'start'});
  });
  if (toolLink && new URLSearchParams(location.search).get('project')==='tool' && location.hash==='#contact') startToolInquiry();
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
        {opacity:0,transform:'translateY(22px) scale(.85)'},{opacity:1,transform:'translateY(0) scale(1)'}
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
