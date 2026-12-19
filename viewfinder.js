(() => {
 const $ = id => document.getElementById(id), camera = $('sunSky'), zoom = $('mapZoom');
 for (const button of document.querySelectorAll('[data-dialog]')) button.addEventListener('click',()=>$(button.dataset.dialog).showModal());
 for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
   if(event.target!==dialog)return;
   const r=dialog.getBoundingClientRect();
   if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
 }
 for(const button of document.querySelectorAll('.phase-card')) button.addEventListener('click',()=>$('windowsPanel').close());
 function toggleCompass(open) {
  camera.classList.toggle('expanded',open);
  zoom.setAttribute('aria-pressed',String(open));
  zoom.setAttribute('aria-label',open?'Shrink sun compass':'Expand sun compass');
  zoom.title=zoom.getAttribute('aria-label');
  zoom.firstElementChild.textContent=open?'⤡':'⤢';
 }
 zoom.addEventListener('click',()=>toggleCompass(!camera.classList.contains('expanded')));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&camera.classList.contains('expanded')&&!document.querySelector('dialog[open]')){toggleCompass(false);zoom.focus()}});
 const dateFmt=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
 function labelSetup(){
  const place=$('place');
  $('shootPlace').textContent=place.selectedOptions[0]?.textContent||'Shoot location';
  const date=new Date($('sunDate').value+'T00:00:00Z');
  $('shootDate').textContent=Number.isNaN(+date)?'Choose date':dateFmt.format(date);
 }
 new MutationObserver(labelSetup).observe($('zone'),{childList:true});
 new MutationObserver(labelSetup).observe($('plannerStatus'),{childList:true});
 $('sunDate').addEventListener('change',labelSetup);
 $('timeNow').addEventListener('click',labelSetup);
 labelSetup();
})();
