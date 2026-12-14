import type { Pen, Point } from './dragonScene';

// Card edges use the same local frame as the dragon. Keep the title and skyline free.
export function drawSideCard(p:Pen,forest:boolean,time:number){
 const {sin,cos,PI}=Math;
 const t=time*(forest?.92:.75)+(forest?1.6:4.3);
 for(const side of [-1,1]){
  for(const row of [0,1]){
   const phase=side*1.73+row*3.1;
   const path=(u:number):Point=>{
    const a=u*PI;
    const lift=sin(a);
    const radius=153+lift*(87+10*sin(1.6*t+phase+2*a)) + (u-.5)*35;
    const trail=row&&side>0?(1-u)**4:0;
    return [276+side*radius-116*trail,435+row*295-u*260+14*sin(1.45*t+phase+a)+side*7+40*trail];
   };
   p.band(path,forest?30:27,forest?1.04:1.10,phase);
   if(!forest){
    p.thread(u=>{const [x,y]=path(u);return [x+side*(9+22*sin(u*6+t+phase)),y-9]},7,.9,phase);
   }
   for(let i=0;i<22;i++){
    const s=i*3.873+phase;
    const u=(i*.618+t*(.11+.085*(1+sin(s))))%1;
    const [x,y]=path(u);
    const z=sin(u*PI);
    const power=z*(.67+.32*cos(3.2*t+s));
    const dx=cos(s+u*5)*31,dy=sin(s+t)*18;
    p.shine(x+dx,y+dy,8+5*sin(s*3),power*1.42,i%5===0);
    if(forest&&i%6===0)p.leaf(x+dx,y+dy,7+3*cos(s),power*1.2,side*(u*3.7+.4*sin(s+2*t)));
   }
  }
  const pulse=.5+.5*sin(2.3*t+side);
  p.shine(276+side*(forest?126:181),forest?47:76,22,pulse*.92,true);
  p.shine(276+side*(forest?11:22),forest?169:143,23,.42+.34*pulse,true);
 }
 p.shine(276,forest?165:150,82,.27+.1*sin(2*t));
}
