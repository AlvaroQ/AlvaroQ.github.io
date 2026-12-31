// A horizontal brush stroke that grows to `uHead`; the drier the brush, the thinner its bristles.
// Used by the skills and by the underline of the letter.
import { NOISE, program } from './gl.ts';

export const createStroke = (gl: WebGL2RenderingContext) => program(gl,
  `in vec2 a;out vec2 v;uniform vec4 uBox;uniform vec2 uRes;
void main(){v=vec2(a.x*(uBox.z+30.),a.y*2.-1.);vec2 p=uBox.xy+vec2(v.x-6.,a.y*uBox.w);gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0,1);}`,
  `in vec2 v;out vec4 o;uniform float uLength,uHead,uDry,uSeed,uAlpha;uniform vec3 uWarm,uDeep;${NOISE}
void main(){float e=abs(v.y),s=v.x/uLength;
 float n=noise(vec2(v.y*3.4+uSeed*7.,v.x*.006+uSeed))*.55+noise(vec2(v.y*11.+uSeed*3.,v.x*.014))*.45,g=noise(vec2(v.y*16.,v.x*.35));
 float dry=mix(uDry*.45,min(.8,uDry+.3),smoothstep(.0,1.,s));
 float a=smoothstep(dry-.12,dry+.12,n+(1.-e)*.16+(g-.5)*.2)*(1.-smoothstep(.62,.8,e-n*.3));
 float tip=uHead-e*e*7.-n*16.,start=e*e*5.+4.*noise(vec2(v.y*5.,uSeed));
 a*=(1.-smoothstep(tip-2.,tip+2.,v.x-6.))*smoothstep(start-1.5,start+1.5,v.x)*uAlpha;
 vec3 c=mix(uWarm,uDeep,smoothstep(.55,1.,e)*.35)*(.86+.24*n);o=vec4(c*a,a);}`);
