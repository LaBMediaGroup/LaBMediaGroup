// The MEMO90's works, with no drawing in it. Real numbers: 2.4 or 1.2 cm/s, tape running right to left, so both reels turn clockwise in play.
export const KEYS=['REC','PLAY','STOP','REW','FFWD','PAUSE'];
const PACK=100.8,START=18.7,END=PACK-1,HUB=4.3**2,THICK=.009/Math.PI,WIND=360,T=Math.PI*2;   // square mm of pack (over pi), mm of tape, mm a second when winding
export function machine(){
 const m={mode:'stop',pause:false,slow:false,x:START,take:0,supply:0,count:0,reset:false,tap:{},v:0,
  // which keys are down. REC takes PLAY down with it, as on the real thing
  down(k){return m.tap[k]>0||(k==='PAUSE'?m.pause:k==='REC'?m.mode==='rec':k==='PLAY'?m.mode==='play'||m.mode==='rec':k==='REW'?m.mode==='rew':k==='FFWD'&&m.mode==='ff')},
  press(k){m.tap[k]=.16;
   if(k==='STOP'){m.mode='stop';m.pause=false}else if(k==='PAUSE')m.pause=!m.pause;else if(k==='SPEED'){m.slow=!m.slow;m.tap={}}else if(k==='RESET')m.count=0;
   else{const n={REC:'rec',PLAY:'play',REW:'rew',FFWD:'ff'}[k];if((n==='rew'||n==='ff'))m.pause=false;if(n==='rew'&&m.x<=0||n!=='rew'&&m.x>=END)return;m.mode=n}},
  get lamp(){return m.mode==='rec'},
  get engaged(){return(m.mode==='rec'||m.mode==='play')&&!m.pause},
  get winding(){return m.mode==='rew'||m.mode==='ff'},
  get busy(){return m.mode!=='stop'&&!m.pause||Object.values(m.tap).some(t=>t>0)||Math.abs(m.v)>.5},
  step(dt){for(const k in m.tap)m.tap[k]=Math.max(0,m.tap[k]-dt);
   const go=m.pause||m.mode==='stop'?0:m.mode==='rew'?-WIND:m.mode==='ff'?WIND:m.slow?12:24;m.v+=(go-m.v)*(1-Math.exp(-dt*(!go?16:Math.abs(go)>30||Math.abs(m.v)>30?7:16)));if(!go&&Math.abs(m.v)<.5)m.v=0;
   const d=m.v*dt;m.x+=d*THICK;if(m.x<=0&&d<0||m.x>=END&&d>0){m.x=Math.min(END,Math.max(0,m.x));m.mode='stop';m.pause=false;m.v=0;return}   // end of the tape: it stops itself
   const a=d/Math.sqrt(HUB+m.x);m.take+=a;m.supply+=d/Math.sqrt(HUB+PACK-m.x);m.count=((m.count+a/T)%1000+1000)%1000},     // the counter is geared to the take-up reel, one count a turn
  // digit drums: each stays put, then rolls over in the last part of its count
  drum(i){const p=[100,10,1][i],q=m.count/p,n=Math.floor(q),f=q-n,w=(m.winding||Math.abs(m.v)>40?1:.12)/(p===1?1:p);return n%10+Math.max(0,(f-(1-w))/w)}};
 return m}
