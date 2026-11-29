// The source points are sampled from images/WhiteBeakerLogo.png. The
// destination samples the actual bevelled lettering, weighted by face area.
export function assemblePoints(scene, mark, aspect) {
  const triangles=[];
  let total=0, seed=1229;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<scene.length;i+=36){
    if(scene[i+11]!==1)continue;
    const [ax,ay]=scene.subarray(i,i+2), [bx,by]=scene.subarray(i+12,i+14), [cx,cy]=scene.subarray(i+24,i+26);
    const area=Math.abs((bx-ax)*(cy-ay)-(cx-ax)*(by-ay))/2;
    if(area>0){total+=area;triangles.push({i,total});}
  }
  const data=[], height=Math.min(2.05,aspect*2.7), cy=aspect<.86?.77:.2;
  for(let p=0;p<mark.length;p+=2){
    const target=random()*total;let lo=0, hi=triangles.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(triangles[mid].total<target)lo=mid+1;else hi=mid;}
    const i=triangles[lo].i, a=Math.sqrt(random()),b=random();
    for(let k=0;k<3;k++)data.push((1-a)*scene[i+k]+a*(1-b)*scene[i+12+k]+a*b*scene[i+24+k]+(k===2?.025:0));
    data.push((mark[p]/255-.5)*height*.92,(.5-mark[p+1]/255)*height+cy,-6.12,random(),random(),random(),0,0,4);
  }
  return new Float32Array(data);
}

export function firstEntrance() {
  if(location.hash || scrollY>1 || performance.now()>1450)return false;
  try {
    if(localStorage.getItem('lab-world-entrance-v1'))return false;
    localStorage.setItem('lab-world-entrance-v1','1');
  }catch{}
  return true;
}
