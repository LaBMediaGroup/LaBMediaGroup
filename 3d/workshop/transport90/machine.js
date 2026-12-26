// The Transport90's works, with no drawing in it. Gear teeth and wheel sizes are the model's own; it runs as if a C90 were loaded.
// Seen from the front in play: flywheel, both reels and tape all run the normal cassette way (reels counter-clockwise, tape left to right).
export const KEYS=['REC','REW','PLAY','FFWD','STOP','PAUSE'];
const PLAY=47.6,WIND=95,HUB=11**2,FULL=494,START=190,THICK=.0115/Math.PI,T=Math.PI*2;  // flywheel rad/s (a 2 mm capstan at 47.6 mm/s; winding runs the motor at double speed), square mm of tape pack over pi
const IDLE=24/28*20/56,WHEEL=22/19.2,FF=WHEEL*25/56;                                    // flywheel to take-up gear in play; flywheel to rubber wheel; flywheel to reel when winding
export function machine(){
 const m={mode:'stop',pause:false,x:START,w:0,v:0,fly:0,wheel:0,idler:0,ring:0,take:0,supply:0,rate:{ring:0,take:0,supply:0,idler:0},count:0,tap:{},
  down(k){return m.tap[k]>0||(k==='PAUSE'?m.pause:k==='REC'?m.mode==='rec':k==='PLAY'?m.mode==='play'||m.mode==='rec':k==='REW'?m.mode==='rew':k==='FFWD'&&m.mode==='ff')},
  press(k){m.tap[k]=.16;
   if(k==='STOP'){m.mode='stop';m.pause=false}else if(k==='PAUSE')m.pause=!m.pause;else if(k==='RESET')m.count=0;
   else{const n={REC:'rec',PLAY:'play',REW:'rew',FFWD:'ff'}[k];if(!n)return;if(n==='rew'||n==='ff')m.pause=false;if(n==='rew'?m.x<=0:m.x>=FULL)return;m.mode=n}},
  get engaged(){return(m.mode==='rec'||m.mode==='play')&&!m.pause},
  get winding(){return m.mode==='rew'||m.mode==='ff'},
  get busy(){return m.mode!=='stop'||Object.values(m.tap).some(t=>t>0)||m.w>.05||Math.abs(m.v)>.2},
  step(dt){for(const k in m.tap)m.tap[k]=Math.max(0,m.tap[k]-dt);
   // the motor runs whenever a tape key is down, PAUSE or not; the heavy flywheel takes a moment
   const to=m.mode==='stop'?0:m.winding?WIND:PLAY;m.w+=(to-m.w)*(1-Math.exp(-dt*(to>m.w?6:4.5)));if(!to&&m.w<.05)m.w=0;
   const rt=Math.sqrt(HUB+m.x),rs=Math.sqrt(HUB+FULL-m.x);
   // tape speed: the capstan sets it in play, the driven reel sets it when winding, and the brakes stop it
   const go=m.engaged?m.w:m.mode==='ff'?m.w*FF*rt:m.mode==='rew'?-m.w*FF*rs:0;m.v+=(go-m.v)*(1-Math.exp(-dt*(go?18:14)));if(!go&&Math.abs(m.v)<.2)m.v=0;
   const d=m.v*dt;m.x+=d*THICK;if(m.x<=0&&d<0||m.x>=FULL&&d>0){m.x=Math.min(FULL,Math.max(0,m.x));m.mode='stop';m.pause=false;m.v=0}   // end of the tape: the feeler trips and the key pops up
   const r=m.rate;r.take=m.v/rt;r.supply=m.v/rs;r.ring=m.engaged?m.w*IDLE:r.take;r.idler=m.w*24/28;                                      // in play the gear runs ahead and the felt clutch slips
   m.fly+=m.w*dt;m.wheel+=m.w*WHEEL*dt;m.idler+=r.idler*dt;m.ring+=r.ring*dt;m.take+=r.take*dt;m.supply+=r.supply*dt;
   m.count=((m.count+r.supply*dt/T*.96)%1000+1000)%1000},                                                                              // belt and worm from the supply reel: just under one count a turn
  drum(i){const p=[100,10,1][i],q=m.count/p,n=Math.floor(q),f=q-n,w=(m.winding||Math.abs(m.v)>120?1:.22)/(p===1?1:p);return n%10+Math.max(0,(f-(1-w))/w)}};
 return m}
