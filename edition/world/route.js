// A single distance along the same rail, in either scroll direction. Anchor
// positions come from the actual sticky chapters, including an open site index.
export const doors=[16,38,60,82];
export const railX=d=>.18+1.18*Math.sin(d*.103)-.51*Math.sin(d*.171);
export const railY=d=>.43*Math.sin(d*.093)+.20*Math.sin(d*.189);

export function measureRoute(hero, cases, head) {
  const marks=[[0,0]];
  cases.forEach((el,i)=>{
    const top=scrollY+el.getBoundingClientRect().top-head;
    const travel=el.offsetHeight-el.querySelector('.case-stage').offsetHeight;
    const door=doors[i];
    marks.push([top,door-6.6],[top+travel*.27,door],[top+travel*.80,door+3.4]);
  });
  const last=cases.at(-1);
  marks.push([last.getBoundingClientRect().bottom+scrollY-head,doors.at(-1)+11]);
  // Weighted harmonic tangents keep speed continuous without overshooting a doorway.
  const slopes=marks.slice(1).map(([x,y],i)=>(y-marks[i][1])/(x-marks[i][0]));
  const tangent=marks.map((_,i)=>i===0?slopes[0]:i===marks.length-1?slopes.at(-1):2/(1/slopes[i-1]+1/slopes[i]));
  return y=>{
    if(y<=0)return 0;
    const j=marks.findIndex(([x])=>x>y);
    if(j<0)return marks.at(-1)[1];
    const [x0,a]=marks[j-1],[x1,b]=marks[j],length=x1-x0,t=(y-x0)/length,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*a+(t3-2*t2+t)*length*tangent[j-1]+(-2*t3+3*t2)*b+(t3-t2)*length*tangent[j];
  };
}
