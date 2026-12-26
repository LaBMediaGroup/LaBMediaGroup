// Two VU needles following made-up music, no sound. A level is a share of 0 VU: 1 is 0 VU, 1.41 is +3.
export const REST=[10**(-4.2/20),10**(-1.2/20)],TOP=10**(3/20),degrees=v=>-43+86*v/TOP;
export function meters(rand=Math.random){
 const at=[...REST],speed=[0,0],room=[0,0];let beat=0,next=0,swell=.5,aim=.5,hit=0;
 return{at,step(dt){
  for(dt=Math.min(dt,.1);dt>0;dt-=1/120){const h=Math.min(dt,1/120);
   next-=h;if(next<=0){next+=.27;const b=beat++%8;if(!b)aim=.3+.7*rand();
    const loud=[1,.3,.72,.35,.9,.4,.78,.5][b]*(.8+.35*rand())*(.74+.4*swell)*(b%4===0&&rand()<.17?1.34:1);hit=Math.max(hit,loud);const lean=.2*(rand()-.5);room[0]=lean;room[1]=-lean}
   swell+=(aim-swell)*h*.9;hit*=Math.exp(-h*7);
   for(let i=0;i<2;i++){const want=Math.min(1.34,(.1+.2*swell+1.15*hit)*(1+room[i])),w=want>at[i]?19:10;speed[i]+=(w*w*(want-at[i])-1.7*w*speed[i])*h;at[i]=Math.max(0,Math.min(1.4,at[i]+speed[i]*h))}}
 }}}
