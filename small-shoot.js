(() => {
  if (!document.documentElement.classList.contains('shoot-mode')) return;
  const rooms = {
    basement: {
      name:'Basement', look:'interview', light:'Start with a diffused panel',
      stories:[
        ['A note in an old box tells its owner exactly what they are about to do.', 'Open the box at a table.', 'Read the prediction on the note.', 'Hold on the hand as it chooses another move.'],
        ['Someone rehearses returning a borrowed object, then slips it back into its box.', 'Rehearse the handoff to an empty chair.', 'Find an old receipt tucked under the object.', 'Close the lid with the apology still unsaid.'],
        ['Two people came downstairs for the same box. Only one remembers what is inside.', 'Frame both people reaching for the box.', 'Catch the first face to recognize the contents.', 'Stay on the lid as the other person quietly closes it.'],
        ['Two friends record a message for their future selves. One has heard the tape before.', 'Seat both friends at a table with a phone recording.', 'Catch one mouthing the other’s next line.', 'Hold on the finger that stops the recording.']
      ]},
    window: {
      name:'Window room',look:'window',light:'Shape the window light',
      stories:[
        ['A person practices waving goodbye in the glass. This time they mean it.', 'Frame the person facing the window.', 'Find the reflection as the rehearsed smile drops.', 'Stay on the glass after they walk away.'],
        ['A message written in the window dust changes how someone leaves the room.', 'Follow one hand reaching for the latch.', 'Reveal the words in the dust.', 'Watch the person sit back down.'],
        ['Two neighbors watch the same patch of street. Only one waves.', 'Frame both people beside the window.', 'Hold on the hand that starts to lift.', 'Catch the look between them after the wave.'],
        ['One roommate cleans the glass while the other tries to save a tiny drawing in the dust.', 'Frame the cloth approaching the drawing.', 'Cut to the second hand stopping the cloth.', 'Show the clean window with one small patch untouched.']
      ]},
    lamp: {
      name:'Lamplit room',look:'practical',light:'Extend the light from a lamp',
      stories:[
        ['Someone packs for a trip but keeps switching the lamp back on to leave one more thing behind.', 'Frame the bag and lamp together.', 'Catch the hand removing the last object.', 'Hold on the object as the lamp goes dark.'],
        ['A night worker finds a note tucked beneath a flickering desk lamp.', 'Frame the worker reaching for the switch.', 'Reveal the note under the lamp base.', 'Stay on the worker turning the light toward the page.'],
        ['Two friends dispute a memory until a photograph enters the pool of lamplight.', 'Frame both people on opposite sides of the lamp.', 'Slide the photograph into the light.', 'Catch the quieter friend pushing it back.'],
        ['One person reads a letter aloud while the other silently edits the ending.', 'Frame the reader under the lamp.', 'Follow the pencil crossing out the last line.', 'Hold on the reader noticing the change.']
      ]}
  };
  const query = new URLSearchParams(location.search);
  const room = Object.hasOwn(rooms,query.get('room')) ? query.get('room') : 'basement';
  const cast = query.get('cast') === '1' ? 1 : 2;
  const time = [30,60,90].includes(Number(query.get('time'))) ? Number(query.get('time')) : 90;
  const take = query.get('take') === '1' ? 1 : 0;
  const form = document.getElementById('shoot-form');
  for (const [name,value] of Object.entries({room,cast,time})) form.elements[name].value=value;
  const setting = rooms[room], [premise,...shots] = setting.stories[(cast-1)*2+take];
  document.getElementById('shoot-meta').textContent = [setting.name,cast===1?'One performer':'Two performers',time+' minutes'].join(' · ');
  document.getElementById('shoot-premise').textContent = premise;
  document.getElementById('shoot-shots').replaceChildren(...shots.map(shot=>{
    const item=document.createElement('li');item.textContent=shot;return item;
  }));
  document.getElementById('shoot-clock').textContent = 'Allow '+time/6+' min to light, '+time*2/3+' min to shoot and '+time/6+' min for pickups.';
  const light=document.getElementById('shoot-light');
  light.href='/room-light.html#'+setting.look;light.textContent=setting.light+' in Room Light ↗';
  const next=new URLSearchParams({shoot:1,cast,room,time,take:1-take});
  document.getElementById('shoot-alt').href='?'+next+'#shoot-card';
  document.getElementById('shoot-print').onclick=()=>window.print();
})();
