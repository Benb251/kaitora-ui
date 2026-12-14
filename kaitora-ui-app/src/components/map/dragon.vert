#version 300 es
layout(location=0) in vec4 vertex;
layout(location=1) in vec3 data;
uniform vec4 frame;
out vec2 pos,uv;
out vec3 fx;
void main(){
 pos=vertex.xy;
 uv=vertex.zw;
 fx=data;
 gl_Position=vec4(((pos+frame.xy)/frame.zw*2.-1.)*vec2(1,-1),0,1);
}