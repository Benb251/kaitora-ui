#version 300 es
precision highp float;
in vec2 pos,uv;
in vec3 fx;
uniform float time;
uniform vec3 glow,light;
uniform sampler2D silk;
out vec4 frag;
float bell(float x){return exp(-x*x);}
void main(){
 float u=uv.x,v=uv.y,k=fx.y;
 float power=fx.x;

 vec3 rgb;
 if(fx.z< -2.5){
   float h=1.-u*u;
   float d=v-.15*h;
   float leaf=1.-smoothstep(.23*h,.23*h+.11,abs(d));
   rgb=glow*(leaf*.84+.29*bell(length(uv)*1.6))+light*leaf*(.36*bell(d*32.)+.35*bell((d-.2*h)*18.));
 } else if(fx.z<0.){
   float r=length(uv);
   float rays=fx.z< -1.5?(bell(u*28.)+bell(v*28.))*bell(2.*r):0.;
   rgb=glow*bell(2.25*r)*.46+light*(bell(8.*r)+rays);
 } else if(fx.z>2.5){
   float sweep=bell((fract(time*.38+k*.261)-u)*7.);
   float feather=max(.07,fwidth(v)*.43);
   rgb=(glow*bell(v*2.)*.42+light*bell(v/feather)*(.45+sweep))*smoothstep(0.,.07,min(u,1.-u));
 } else {
   float wave=u*15.-time*2.+k;
   float a=v+.14*sin(wave*.62);
   float filament=texture(silk,vec2(.43+a*.67,.5+.49*sin(wave*.52+1.))).r;
   float hot=.5+.5*cos(1.4*wave+.8*sin(wave));
   float strand=bell((a+.28*sin(wave*.67))*31.)+.7*bell((a-.41*cos(wave*.64))*42.);
   float core=bell(a*14.)*(.35+.75*hot)+.44*strand;
   rgb=glow*(bell(a*2.)*(.28+.34*hot)+bell(v*2.8)*filament*.6)+light*core;
   if(fx.z>1.5)rgb=glow*(bell(v*2.)*.38)+light*bell(v*16.)*(.48+hot*.46);
   power*=smoothstep(0.,.23,min(u,1.-u));
   if(fx.z>1.5){
     // Roof tiers and outer watchtowers occlude the far side of the orbit.
     float y=pos.y;
     float w=y<88.?54.:y<159.?131.:y<223.?148.:y<302.?202.:225.;
     power*=smoothstep(w-7.,w+8.,abs(pos.x-251.))*smoothstep(-17.,12.,y);
   }
 }
 if(fx.z==1.){
   float across=abs(pos.x-251.);
   float tower=smoothstep(188.,196.,across)*(1.-smoothstep(203.,210.,across));
   power*=mix(smoothstep(148.,174.,across)*(1.-tower),1.,smoothstep(.37,.56,u));
 }
 rgb*=power;
 frag=vec4(rgb,max(rgb.r,max(rgb.b,rgb.g)));
}