import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../home-refresh.js',import.meta.url),'utf8');
function harness({scroll=0, dialog=false, input=false}={}) {
  const listeners = {}, timers = [], fills = [];
  let reloads = 0;
  class Element {
    addEventListener(type,fn) {listeners[type]=fn}
    contains(el) {return el === target}
    closest() {return input ? this : null}
    dispatchEvent(event) {fills.push(event.detail)}
  }
  const opening = new Element(), target = new Element();
  const label = {textContent:'', style:{setProperty(){}}};
  const context = {
    Element, scrollY:scroll,
    CustomEvent:class {constructor(type, {detail}) {this.type=type; this.detail=detail}},
    document:{
      documentElement:{classList:{contains:()=>false}},
      querySelector(selector) {
        if (selector === '#open') return opening;
        if (selector === '#pull-status') return label;
        return dialog ? {} : null;
      }
    },
    matchMedia:query=>({matches:query.includes('pointer: coarse')}),
    addEventListener(type,fn) {listeners[type]=fn},
    setTimeout(fn) {timers.push(fn)},
    location:{reload(){reloads++}}
  };
  vm.runInNewContext(source,context);
  function fire(name,x=10,y=10,count=1) {
    const touches = Array.from({length:count},()=>({clientX:x,clientY:y}));
    listeners[name]({target,touches,cancelable:true,preventDefault(){}});
  }
  return {fire,fills,label,finish(){timers.forEach(fn=>fn());return reloads}};
}
test('short pull settles without a reload',()=>{const h=harness();h.fire('touchstart');h.fire('touchmove',10,50);assert.ok(h.fills[0]>0 && h.fills[0]<1);h.fire('touchend');assert.equal(h.fills.at(-1),0);assert.equal(h.finish(),0)});
test('armed pull refreshes once after release',()=>{const h=harness();h.fire('touchstart');h.fire('touchmove',10,190);assert.equal(h.label.textContent,'Release to refresh');h.fire('touchend');h.fire('touchend');assert.equal(h.finish(),1)});
test('canceled armed pull does not refresh',()=>{const h=harness();h.fire('touchstart');h.fire('touchmove',10,190);h.fire('touchcancel');assert.equal(h.finish(),0)});
test('horizontal swipe does not become refresh',()=>{const h=harness();h.fire('touchstart');h.fire('touchmove',190,30);h.fire('touchmove',190,240);h.fire('touchend');assert.equal(h.finish(),0)});
test('dialogs, form controls, and scrolled pages block refresh',()=>{for(const options of [{dialog:true},{input:true},{scroll:100}]){const h=harness(options);h.fire('touchstart');h.fire('touchmove',10,190);h.fire('touchend');assert.equal(h.finish(),0)}});
test('multi-touch cancels a pull',()=>{const h=harness();h.fire('touchstart');h.fire('touchmove',10,190,2);h.fire('touchend');assert.equal(h.finish(),0)});

test('a pull begun while the opening loads survives its first pageshow',()=>{
  const h=harness();
  h.fire('touchstart');
  h.fire('touchmove',10,50);
  h.fire('pageshow');
  h.fire('touchmove',10,190);
  h.fire('touchend');
  assert.equal(h.finish(),1);
});
