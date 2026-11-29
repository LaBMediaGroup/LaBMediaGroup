// Model space follows the optical axis: the camera travels toward negative Z.
// Each interleaved vertex stores position, normal, linear tint, image UV and surface type.
import {doors, railX, railY} from './route.js';

const brass = [.59, .40, .20], ink = [.11, .14, .145], bone = [.68, .63, .52];
const guide = [.95, .61, .28];
export const focal = 1.9;
export const titleZ = -6.2;

export function makeScene(glyphs, aspect) {
  const mesh = [];
  function point(p, n, color, u, v, kind) {
    mesh.push(...p, ...n, ...color, u, v, kind);
  }
  function quad(corners, normal, color, kind = 0, uv = [[0,1],[1,1],[1,0],[0,0]]) {
    for (const i of [0,1,2,0,2,3]) point(corners[i], normal, color, ...uv[i], kind);
  }
  function block(x,y,z,w,h,d,color,kind=0) {
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2;
    quad([[l,b,f],[r,b,f],[r,t,f],[l,t,f]],[0,0,1],color,kind);
    quad([[r,b,k],[l,b,k],[l,t,k],[r,t,k]],[0,0,-1],color,kind);
    quad([[r,b,f],[r,b,k],[r,t,k],[r,t,f]],[1,0,0],color,kind);
    quad([[l,b,k],[l,b,f],[l,t,f],[l,t,k]],[-1,0,0],color,kind);
    quad([[l,t,f],[r,t,f],[r,t,k],[l,t,k]],[0,1,0],color,kind);
    quad([[l,b,k],[r,b,k],[r,b,f],[l,b,f]],[0,-1,0],color,kind);
  }

  const halfHeight=-titleZ/focal, halfWidth=halfHeight*aspect;
  const narrow=aspect<.86, lines=narrow?['LAB','MEDIA']:['LAB MEDIA'];
  const advance = c => c===' ' ? .25 : glyphs[c].advance;
  const measure = word => [...word].reduce((sum,c)=>sum+advance(c),0);
  const widest=Math.max(...lines.map(measure));
  const size=Math.min(halfWidth*(narrow?1.79:1.80)/widest,halfHeight*(narrow?.66:1.07));
  const firstBase=narrow ? halfHeight*.61-size*.90 : -.28*size;
  lines.forEach((line,row)=>{
    let x=-measure(line)*size/2;
    const y=firstBase-row*size*1.11;
    for(const c of line) {
      if(c!==' ') {
        const {vertices,indices}=glyphs[c];
        for(const index of indices) {
          const k=index*6;
          const pos=[x+vertices[k]/4096*size, y+vertices[k+1]/4096*size,titleZ+(vertices[k+2]/4096-.107)*size*2.55];
          const n=vertices.slice(k+3,k+6).map(v=>v/127);
          point(pos,n,n[2]>.999?bone:brass,(pos[0]/halfWidth+1)/2,(1-pos[1]/halfHeight)/2,n[2]>.999?1:-1);
        }
      }
      x+=advance(c)*size;
    }
  });

  // Offset blocks leave a sightline through successive apertures. Long bright
  // seams and the perforated rails give each camera move a foreground edge.
  for(let i=0;i<33;i++) {
    const z=-7-i*3.5;
    const shift=Math.sin(i*.71)*.62, side=i%2?1:-1;
    const half=4.5+Math.sin(i*.32)*1.25;
    const columnHeight=4.2+Math.cos(i*.79)*1.15;
    block(shift+side*(half+1.1),0,z,2.2,columnHeight*2,1.10, i%4===1?bone:ink);
    block(shift-side*(half+.38),.25,z-.75,.76,columnHeight*2.3,.23,brass);
    block(shift,-columnHeight-.28,z,half*2+2,.56,.96,ink);
    block(shift,columnHeight+.14,z,half*2+1,.28,.38,ink);
    block(shift+side*(half+.025),0,z+.56,.045,columnHeight*2,.018,guide,2);
    block(shift,-columnHeight+.01,z+.51,half*2,.045,.012,guide,2);
    for(let slot=-3;slot<=3;slot++) {
      block(shift+side*(half+.25),slot*.83,z+.57,.20,.29,.025,[.028,.035,.031]);
    }
  }
  // Broad slats catch an alternating warm and cold light beyond the title.
  for(let i=0;i<19;i++) {
    const x=(i-9)*.72;
    block(x,-4.95,-57,.66,.12,117, i%4===0?brass:ink);
    block(x,5.55,-60,.62,.35,125,ink);
  }
  const accents=[[.95,.86,.24],[.72,.82,.38],[.58,.81,.88],[.88,.54,.31]];
  doors.forEach((distance,i)=>{
    const x=railX(distance), y=railY(distance), z=-distance, halfW=1.50, halfH=2.12;
    const col=accents[i], seam=.075;
    // The image is mounted inside a deep, open frame. Close to the glass
    // its aperture opens onto the next bay, so the camera physically passes through.
    for(const sign of [-1,1]){
      block(x+sign*(halfW+.13),y,z,.26,halfH*2+.52,.52,ink);
      block(x+sign*(halfW+.035),y,z+.27,seam,halfH*2+.10,.035,col,2);
      block(x,y+sign*(halfH+.13),z,halfW*2,.26,.52,brass);
      block(x,y+sign*(halfH+.035),z+.27,halfW*2+.08,seam,.035,col,2);
      for(let j=0;j<6;j++){
        const span=2.62+.16*j;
        block(x+sign*span, y, z-j*.58, .08, 4.7+j*.25,.32, j%3===0?col:ink);
      }
    }
    const u0=(i+.003)/4,u1=(i+.997)/4;
    quad([[x-halfW,y-halfH,z],[x+halfW,y-halfH,z],[x+halfW,y+halfH,z],[x-halfW,y+halfH,z]],
      [0,0,1],col,5+i,[[u0,1],[u1,1],[u1,0],[u0,0]]);
  });
  return new Float32Array(mesh);
}
