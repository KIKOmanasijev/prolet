/** North frontage on the Orizari bend. Metres along the road, up, then towards the street.
 * June 2026 reference. The road is surveyed, the building dimensions are estimates. */
import { frontage } from '../../shared/south.js';
import { OX, OY } from '../../shared/size.js';
import { Side, pane, tiled, type Builder } from './facade.js';
import type { Kit } from './south.js';
import type { Shape, V3 } from './shape.js';

const cream = '#fff2da', pink = '#dfa991', iron = '#363435', tile = '#ac5139';
function p(x:number,y:number,z:number): V3 {
  const [a,b]=frontage(x,z);
  return [a+OX,y,b+OY];
}

export function peachHouse(k: Kit, b: Builder, quick: boolean) {
  const {hard,shine,mirror} = k;
  const panel = (s:Shape,c:string,x:number,y:number,X:number,Y:number,z:number) =>
    s.tint(c).quad(p(x,y,z),p(X,y,z),p(X,Y,z),p(x,Y,z));
  const rod = (a:V3,b:V3,r=.023,c=iron) => shine.tint(c).pipe(a,b,r,r,quick?4:6);
  const floor = (x:number,X:number,y:number,z:number,Z:number,c:string) =>
    hard.tint(c).quad(p(x,y,Z),p(X,y,Z),p(X,y,z),p(x,y,z));
  const left=p(-7.5,0,-15), right=p(7.5,0,-15);
  const front = new Side([left[0],left[2]],[right[0],right[2]]);
  const plaster=(x:number,X:number,y:number,Y:number,z:number) =>
    front.rect(b.walls.tint(pink),x+7.5,y,X+7.5,Y,z+15);
  // Main shell and recessed centre. Keep the two verandas open.
  for (const d of [-1,1]) {
    const x=7.5*d;
    const a=p(x,0,d<0?-26:-15), e=p(x,0,d<0?-15:-26);
    const side=new Side([a[0],a[2]],[e[0],e[2]]);
    side.rect(b.walls.tint(pink),0,-.65,11,6.55);
    side.box(b.trim.tint(cream),0,3.02,11,3.17,0,.095);
    side.box(b.trim.tint('#8f8173'),0,-.45,11,.36,0,.07);
    plaster(Math.min(x,3.3*d),Math.max(x,3.3*d),-.55,6.55,-15);
    panel(hard,cream,x-.09,-.5,x+.09,6.55,-14.94);
    hard.tint(pink).quad(p(3.3*d,-.4,-16.5),p(3.3*d,-.4,-15),p(3.3*d,8.65,-15),p(3.3*d,8.65,-16.5));
    for(const s of [2,5.4,8.9]) for(const y of [.91,4.03]) {
      side.box(b.trim.tint(cream),s-.83,y-.09,s+.83,y+1.58,0,.1);
      b.put(side,s-.72,y,s+.72,y+1.48,.114,pane(y>3?'curtain':'half'),'#fff7ea',s===5.4 && y>3?1:0);
      side.box(b.trim.tint(cream),s-.88,y-.14,s+.88,y-.05,0,.21);
      if(y>3) side.box(b.metal.tint('#894139'),s-.91,y+1.6,s+.91,y+1.68,0,.39);
    }
    side.box(b.trim.tint(cream),0,6.41,11,6.55,0,.16);
    rod(side.p(.2,0,.14),side.p(.2,6.6,.14),.058,'#bfb9ac');
    // Two terracotta slopes and white bargeboards.
    b.roof.color=tiled(tile);
    b.roof.sheet(p(8.1*d,6.55,-26.6),p(8.1*d,6.55,-14.45),p(0,10.1,-14.45),p(0,10.1,-26.6),2.4);
    rod(p(0,10.1,-14.45),p(8.1*d,6.55,-14.45),.105,cream);
    rod(p(8.1*d,6.55,-26.6),p(8.1*d,6.55,-14.45),.085,cream);
    for (let i=1;i<=(quick?3:7);i++) rod(p(8.1*d,6.55,-15-i*1.42),p(0,10.1,-15-i*1.42),.033,'#853c2d');
  }
  panel(hard,pink,-7.5,-.55,7.5,6.55,-26);
  hard.tint(pink).tri(p(-7.5,6.55,-26),p(7.5,6.55,-26),p(0,10,-26));
  // The attic balcony is open between its two columns.
  for (const d of [-1,1]) hard.tint(pink).tri(p(7.5*d,6.55,-15),p(3.3*d,6.55,-15),p(3.3*d,8.48,-15));
  hard.tint(pink).tri(p(-3.3,8.7,-16.5),p(3.3,8.7,-16.5),p(0,10,-16.5));
  plaster(-3.3,3.3,-.5,8.7,-16.5);
  for (const x of [-5.4,5.4]) front.box(b.trim.tint('#9b8271'),x+5.45,-.52,x+9.55,.27,0,.09);
  for (const y of [3.15,6.38]) {
    panel(hard,cream,-7.6,y-.13,7.6,y,-14.89);
    floor(-3.4,3.4,y,-16.5,-13.15,cream);
    panel(hard,cream,-3.4,y-.17,3.4,y,-13.14);
    for (const x of [-3.2,3.2]) {
      if (y<4) rod(p(x,0,-13.38),p(x,8.75,-13.38),.19,cream);
      rod(p(x,y+1,-15),p(x,y+1,-13.3));
    }
    rod(p(-3.25,y+1,-13.26),p(3.25,y+1,-13.26),.034);
    for(let i=0;i<=18;i++) {
      const x=-3.24+i*.36;
      rod(p(x,y+.16,-13.26),p(x,y+1,-13.26),.014);
    }
    for(let j=0;j<3;j++) for(let i=0;i<8;i++) {
      const x=-3.3+j*2.2+i*.275, h=(t:number)=>y+.15+.52*Math.sin(t*Math.PI/8);
      const a=p(x,h(i),-13.19), b=p(x+.275,h(i+1),-13.19);
      hard.tint(pink).quad(p(x,y,-13.19),p(x+.275,y,-13.19),b,a);
      rod(a,b,.045,cream);
    }
  }
  const arch=(x:number,y:number,w:number,h:number,z:number)=>{
    panel(hard,cream,x-w-.105,y-.1,x+w+.105,y+h,z);
    b.put(front,x+7.5-w,y,x+7.5+w,y+h,z+15.021,pane(w>1?'balcony':'curtain'),'#fbf7ef',x<0?.9:.05);
    front.box(b.trim.tint(cream),x+7.32-w,y-.16,x+7.68+w,y-.095,z+15,z+15.18);
    for(let i=0;i<10;i++) {
      const at=(j:number)=>p(x+w*Math.cos(j*Math.PI/10),y+h+.64*Math.sin(j*Math.PI/10),z+.018);
      mirror.tint('#67808a').tri(p(x,y+h,z+.018),at(i),at(i+1));
      rod(at(i),at(i+1),.079,cream);
    }
    rod(p(x,y,z+.045),p(x,y+h+.62,z+.045),.035,cream);
  };
  for(const x of [-5.3,5.3]) {
    arch(x,3.95,.59,1.13,-14.93);
    panel(hard,cream,x-.59,6.79,x+.59,7.76,-14.9);
    b.put(front,x+7.02,6.9,x+7.98,7.65,.12,pane('small'));
    b.put(front,x+6.34,.52,x+8.66,1.56,.052,pane('wide'),'#fff4da',x>0?.85:0);
    const a=p(x-1.16,1.56,-14.95),peak=p(x,2.68,-14.95),c=p(x+1.16,1.56,-14.95);
    mirror.tri(c,peak,a); rod(a,peak,.075,cream); rod(peak,c,.075,cream);
  }
  arch(0,3.15,1.35,1.61,-16.43);
  for(const y of [0,6.38]) panel(mirror,'#3c464b',-.72,y,.72,y+2.15,-16.42);
  floor(-3.5,3.5,8.71,-15,-13,cream);
  panel(hard,cream,-3.5,8.55,3.5,8.71,-13);
  for(const x of [-3.65,3.65]) {
    const a=p(x,8.75,-12.7),b=p(0,10.32,-12.7);
    hard.tint(tile).quad(a,b,p(0,10.32,-18),p(x,8.75,-18)); rod(a,b,.11,cream);
  }
  // Roof vent and chimney above the front pediment.
  for(const d of [-1,1]) {
    b.roof.sheet(p(1.6*d,10.58,-22),p(1.6*d,10.58,-19),p(0,11.26,-19),p(0,11.26,-22),2.4);
    panel(hard,cream,-1.36,9.52,1.36,10.58,-20.5+1.32*d);
    hard.tint(cream).quad(p(d*1.34,9.42,-21.8),p(d*1.34,9.42,-19.2),p(d*1.34,10.58,-19.2),p(d*1.34,10.58,-21.8));
  }
  front.box(b.trim.tint('#a45038'),2.9,7.1,3.55,9.15,-8,-7.34);
  front.box(b.trim.tint('#75665c'),2.82,9.15,3.63,9.28,-8.08,-7.26);
  // Curved sheet-metal carport on the left. Its clear opening faces the driveway.
  for(let i=0;i<10;i++) {
    const v=(j:number,z:number)=>p(-13.55+.51*j,2.65+.67*Math.sin(j*Math.PI/10),z);
    hard.tint(i%2?'#914538':'#aa5946').quad(v(i,-14.6),v(i+1,-14.6),v(i+1,-7.7),v(i,-7.7));
    rod(v(i,-7.7),v(i+1,-7.7),.05);
  }
  for(const x of [-13.55,-8.45]) for(const z of [-14.6,-7.7]) rod(p(x,-.28,z),p(x,2.65,z),.065);
}

/** Scalloped stone base, black iron wheels and pale spokes, following ground height. */
export function fanFence(k:Kit,quick:boolean) {
  const n=quick?10:16;
  for(let i=0;i<7;i++) {
    const x=-7+2*i;
    const edge=(j:number)=>p(x+Math.cos(j*Math.PI*2/n),1+.62*Math.sin(j*Math.PI*2/n),-7);
    for(let j=0;j<n;j++) {
      k.shine.tint(iron).pipe(edge(j),edge(j+1),.035,.035,4);
      k.shine.tint('#d8d6c9').pipe(p(x,1,-7),edge(j),.012,.012,3);
      if(j>=n/2) k.hard.tint('#a69a88').quad(edge(j),edge(j+1),p(x+Math.cos((j+1)*Math.PI*2/n),-.15,-7),p(x+Math.cos(j*Math.PI*2/n),-.15,-7));
    }
    k.shine.tint(cream).pipe(p(x,1,-7.04),p(x,1,-6.95),.11,.11,8);
    if(!quick) for(let j=0;j<9;j++) {
      const u=x-.86+j*.2, y=.46+.42*(u-x)**2;
      k.hard.tint(j%3?'#938979':'#c4b49d').tri(p(u,y,-6.99),p(u+.17,y-.14,-6.99),p(u+.03,y-.26,-6.99));
      const h=.86+.44*Math.sin(i*9+j);
      const [X,,Z]=p(u,h,-7.24);
      if(j%3===0) k.leaf.tint(i%2?'#c94752':'#df947a').lathe(X,h,Z, [[.012,-.05],[.065,0],[.02,.06]],5);
    }
    k.shine.tint(iron).pipe(p(x-1,0,-7),p(x-1,1.62,-7),.035,.035,4);
  }
}
