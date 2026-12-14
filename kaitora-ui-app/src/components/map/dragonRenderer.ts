import type { FactionId } from '../../data/gameData';
import {drawDeer} from './deerScene';
import {drawSpider} from './spiderScene';
import {drawSideCard} from './sideCards';
import {drawDragon,type Pen, type Point} from './dragonScene';
import {lustre} from './dragonLustre';
import vert from './dragon.vert?raw';
import frag from './dragon.frag?raw';

// One interleaved buffer holds every ribbon and sprite for this view.
function geometry(id:FactionId){
 const data=new Float32Array(8192*7);
 let n=0;
 function vertex(x:number,y:number,u:number,v:number,p:number,k:number,f:number){
 data[n++]=x;data[n++]=y;data[n++]=u;data[n++]=v;data[n++]=p;data[n++]=k;data[n++]=f;
 }
 const corners=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
 function strip(curve:(u:number)=>Point,width:number,p:number,k:number,kind:number){
 const count=kind===3?40:72;
 let [x,y]=curve(0),nx=0,ny=0;
 for(let i=1;i<=count;i++){
 const u=i/count,prev=(i-1)/count;
 const [bx,by]=curve(u),s=width/(Math.hypot(bx-x,by-y)||1),mx=(y-by)*s,my=(bx-x)*s;
 if(i===1){nx=mx;ny=my}
 for(const [a,b] of corners){
 if(a===1)vertex(bx+b*mx,by+b*my,u,b,p,k,kind);
 else vertex(x+b*nx,y+b*ny,prev,b,p,k,kind);
 }
 x=bx;y=by;nx=mx;ny=my;
 }
 }
 const pen:Pen={
 shine(x,y,r,p,star){for(const [a,b] of corners)vertex(x+r*a,y+r*b,a,b,p,0,star?-2:-1)},
 leaf(x,y,r,p,k){const dx=r*Math.cos(k),dy=r*Math.sin(k);for(const [a,b] of corners)vertex(x+a*dx-b*dy,y+a*dy+b*dx,a,b,p,k,-3)},
 thread(path,w,p,k){strip(path,w,p,k,3)},
 band(path,w,p,k,behind,ring){strip(path,w,p,k,ring?2:behind?1:0)}
 };
 return (world:boolean,t:number)=>{n=0;
 if(id==='dragon')drawDragon(pen,world,t);
 else if(!world)drawSideCard(pen,id==='deer',t);
 else if(id==='deer')drawDeer(pen,t);
 else drawSpider(pen,t);
 return data.subarray(0,n)}
}

const colors = {
 dragon:[[1,.62,.20],[1,.92,.66]],
 deer:[[.075,.91,.44],[.65,1,.85]],
 spider:[[.64,.17,1],[1,.73,1]]
};
export function makeRenderer(canvas:HTMLCanvasElement,world:boolean,id:FactionId){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false});
 if(!gl)return;
 const program=gl.createProgram()!;
 for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]] as const){
 const shader=gl.createShader(type)!;
 gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
 console.warn(gl.getProgramInfoLog(program));gl.deleteProgram(program);return;
 }
 gl.useProgram(program);
 const vb=gl.createBuffer(),tex=gl.createTexture();
 gl.bindBuffer(gl.ARRAY_BUFFER,vb);
 for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4-i,gl.FLOAT,false,28,i*16)}
 gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,32,64,0,gl.RED,gl.UNSIGNED_BYTE,lustre);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 gl.uniform4f(gl.getUniformLocation(program,'frame'),32,world?32:0,canvas.width,canvas.height);
 const [glow,core]=colors[id];
 gl.uniform3fv(gl.getUniformLocation(program,'glow'),glow);
 gl.uniform3fv(gl.getUniformLocation(program,'light'),core);
 const time=gl.getUniformLocation(program,'time'),batch=geometry(id);
 return {
 draw(t:number){const data=batch(world,t);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(time,t);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/7)},
 dispose(){gl.deleteBuffer(vb);gl.deleteTexture(tex);gl.deleteProgram(program)}
 };
}
