// About: ink drops gather into the bust, then a front of ink develops the real photograph, which
// stays sharp from then on. It only plays on the way in; leaving the section changes nothing.
import { coarse, type Frame } from './stage.ts';
import { setStyle } from './dom.ts';
import { NOISE, points, program, quad, texture } from './gl.ts';
import { clamp, smooth } from './math.ts';

/** Grid the photograph is sampled on to place the drops. */
const SAMPLE = { width: 300, height: 400 };

const BOX = 'uniform vec4 uRect;uniform vec2 uRes;vec4 clip(vec2 p){return vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0,1);}';

const BLOT = `in vec2 v;out vec4 o;uniform vec3 uWarm,uDeep;uniform float uGrow;${NOISE}
void main(){float g=atan(v.y,v.x),r=length(v);vec2 d=vec2(cos(g),sin(g));
 float R=(.62+.3*fbm(d*1.3+4.)+.1*pow(noise(d*5.),3.))*uGrow,x=R-r;
 float a=smoothstep(0.,.01,x),n=fbm(v*1.7+3.+1.6*fbm(v*2.3)),b=fbm(v*16.),bloom=smoothstep(.05,0.,abs(fbm(v*1.5+9.)-.5));
 vec3 k=mix(uDeep,uWarm,smoothstep(.2,.85,n+v.y*-.25));k*=.74+.42*n+.1*b;k=mix(k,k*.8,bloom*.5);k=mix(k,uDeep*.66,smoothstep(.05,0.,x)*.75);
 o=vec4(k*a,a);}`;

// The bottom and right fades are the ones of the CSS mask, so the hand-over to the <img> is invisible
const DEVELOP = `in vec2 v;out vec4 o;uniform sampler2D uPhoto;uniform float uProgress;uniform vec3 uInk,uWarm,uDeep;${NOISE}
void main(){vec4 t=texture(uPhoto,v);vec2 q=v*vec2(1.,1.333);
 float x=uProgress*2.1-.35-length(q-vec2(.5,.62))-(fbm(q*4.5)-.5)*.6;
 float a=t.a*smoothstep(0.,.02,x)*clamp((1.-v.y)/.14,0.,1.)*clamp((1.-v.x)/.1,0.,1.);
 vec3 c=t.rgb/max(t.a,.001);float l=dot(c,vec3(.3,.59,.11));
 c=mix(mix(uDeep*.55,mix(uWarm,uInk,smoothstep(.3,.9,l)),smoothstep(.05,.7,l)),c,smoothstep(.12,.62,x));
 o=vec4(c*a,a);}`;

const DROPS_VS = `in vec4 a;uniform float uSize,uIn,uTime,uDpr,uDark,uFade;out float vTone,vAlpha;${BOX}
float h(float n){return fract(sin(n*127.1+3.7)*43758.5);}
void main(){float r1=a.w,r2=h(a.w),r3=h(a.w+.71);
 float k=smoothstep(r1*.5,r1*.5+.5,uIn);
 vec2 home=uRect.xy+a.xy*uRect.zw,mid=uRect.xy+uRect.zw*vec2(.5,.45);
 float g=r2*6.283+uTime*.12+(1.-k)*3.4,q=uRect.w*(.25+.75*r3);
 vec2 p=mix(mid+vec2(cos(g)*.62,sin(g)*.6)*q,home,k);
 float tone=.14+.86*mix(1.-a.z,a.z,uDark);vTone=tone;vAlpha=mix(.7*smoothstep(.02,.4,uIn),1.,k)*uFade;
 gl_PointSize=max(1.,(.5+3.*tone)*uSize*uRect.w/760.*uDpr*mix(1.4+r3*1.6,1.25,k));gl_Position=clip(p);}`;
const DROPS_FS = `in float vTone,vAlpha;out vec4 o;uniform vec3 uInk,uWarm,uDeep;
void main(){float d=length(gl_PointCoord-.5),m=(1.-smoothstep(.32,.5,d))*vAlpha;
 vec3 c=mix(mix(uDeep,uWarm,smoothstep(.05,.45,vTone)),uInk,smoothstep(.4,.8,vTone));o=vec4(c*m,m);}`;

/** Drop positions, tone and seed (x, y, tone, seed) sampled from the photograph. */
function sampleDrops(image: HTMLImageElement) {
  const { width, height } = SAMPLE;
  const context = Object.assign(document.createElement('canvas'), SAMPLE).getContext('2d', { willReadFrequently: true });
  if (!context) return [];
  context.drawImage(image, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  const drops: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const [r = 0, g = 0, b = 0, alpha = 0] = data.subarray(i, i + 4);
    if (alpha <= 120 || Math.random() > (coarse ? 0.38 : 0.6)) continue;
    const n = i / 4;
    const row = Math.floor(n / width) / height;
    if (Math.random() > smooth(1, 0.84, row)) continue; // thins out where the photo fades
    drops.push(((n % width) + Math.random()) / width, row, (r * 0.3 + g * 0.59 + b * 0.11) / 255, Math.random());
  }
  return drops;
}

export async function createPortrait(gl: WebGL2RenderingContext, image: HTMLImageElement) {
  const vertex = `in vec2 a;out vec2 v;${BOX}void main(){v=a;gl_Position=clip(uRect.xy+a*uRect.zw);}`;
  const blot = program(gl, vertex.replace('v=a;', 'v=a*2.-1.;'), BLOT);
  const develop = program(gl, vertex, DEVELOP);
  const drops = program(gl, DROPS_VS, DROPS_FS);
  const drawQuad = quad(gl);
  image.loading = 'eager';
  const photo = await texture(gl, image);
  const drawDrops = points(gl, sampleDrops(image));

  // Already on screen when the photo arrives: it stays as it is
  const { top } = image.getBoundingClientRect();
  let done = top < innerHeight && scrollY > 0;

  return (f: Frame, rect: DOMRect) => {
    const box = image.getBoundingClientRect();
    const uRect = [box.left, box.top, box.width, box.height];
    const shared = { uRes: [f.width, f.height], uInk: f.colors.ink, uWarm: f.colors.ink2, uDeep: f.colors.accent };
    // Measured in scroll, not in screen position: on tall screens nothing shows until the reader moves
    const t = clamp(f.scroll / Math.max(1, rect.top + f.scroll - f.height * 0.1));
    const developed = smooth(0.55, 0.98, t);
    if (t < 0.05) done = false; // plays again only when the section is entered again from the top
    if (developed >= 0.999 || f.paused) done = true;

    const size = box.width * 1.32;
    const grow = done ? 1 : smooth(0.4, 0.95, t);
    if (grow > 0) {
      blot.use({ ...shared, uRect: [box.left + (box.width - size) / 2, box.top + box.height * 0.47 - size / 2, size, size], uGrow: grow });
      drawQuad();
    }
    setStyle(image, 'opacity', done ? '1' : '0');
    if (done) return false;

    if (developed > 0) {
      develop.use({ ...shared, uRect, uPhoto: photo.id, uProgress: developed });
      drawQuad();
    }
    const gathered = smooth(0.12, 0.74, t);
    drops.use({ ...shared, uRect, uSize: coarse ? 1.5 : 1, uIn: gathered, uTime: f.time, uDpr: f.dpr, uDark: document.documentElement.classList.contains('light') ? 0 : 1, uFade: 1 - smooth(0.35, 0.95, developed) });
    drawDrops();
    return t > 0.05 && gathered < 1; // loose drops keep drifting
  };
}
