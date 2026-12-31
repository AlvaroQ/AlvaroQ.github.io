// Project covers developed by a front of ink. One hidden WebGL canvas renders each frame, which is
// copied into the 2D canvas of the card: the covers keep their place in the page (sheets overlap).
import type { Frame } from './stage.ts';
import { NOISE, program, quad, texture } from './gl.ts';
import { fitOf } from './math.ts';

export interface Cover {
  image: HTMLImageElement;
  /** Undefined until the image is on the GPU. */
  photo?: { id: WebGLTexture; width: number; height: number };
}

interface Shot {
  cover: Cover;
  /** Cover underneath; bare paper without it. */
  under?: Cover;
  progress: number;
  /** Where the ink lands, 0..1 in the box. */
  from: readonly [number, number];
  seed: number;
  /** Ripple under the pointer: strength and position. */
  hover?: number;
  at?: readonly [number, number];
}

const FRAGMENT = `in vec2 v;out vec4 o;
uniform sampler2D uUnder,uCover;uniform float uProgress,uHasUnder,uSeed,uHover,uTime,uAspect;uniform vec2 uFrom,uAt,uFit,uUnderFit;uniform vec3 uWarm,uDeep,uInk;${NOISE}
vec4 photo(sampler2D t,vec2 uv,vec2 fit){vec2 p=(uv-.5)*fit+.5;vec2 e=step(vec2(0),p)*step(p,vec2(1));return texture(t,p)*e.x*e.y;}
void main(){vec2 k=vec2(uAspect,1.),q=v*k,e=(v-uAt)*k;float d=length(e);
 vec2 uv=clamp(v-e/max(d,.001)/k*sin(d*46.-uTime*6.)*exp(-d*5.)*.011*uHover,.002,.998);
 vec2 w=vec2(fbm(q*2.2+uSeed),fbm(q*2.2+uSeed+7.));
 float n=fbm(q*3.+w*1.8+uSeed),f=fbm(q*15.+w*3.),far=max(max(length(uFrom*k),length((uFrom-1.)*k)),max(length((uFrom-vec2(1,0))*k),length((uFrom-vec2(0,1))*k)));
 float x=uProgress*(far+1.05)-.5-length(q-uFrom*k)+(n-.5)*.9+(f-.5)*.12,m=smoothstep(0.,.008,x);
 vec4 t=photo(uCover,uv,uFit);vec3 rgb=t.rgb/max(t.a,.001);float l=dot(rgb,vec3(.3,.59,.11));
 vec3 c=mix(mix(uDeep*.35,mix(uWarm,uInk,smoothstep(.35,.9,l)),smoothstep(.0,.7,l)),rgb,smoothstep(.1,.55,x));
 c=mix(c,uDeep,smoothstep(.07,0.,x)*.85);
 float s=smoothstep(.95,.97,noise(q*21.+uSeed)+.2*noise(q*57.))*smoothstep(-.26,-.08,x)*(1.-m)*step(.001,uProgress);
 vec4 base=uHasUnder>.5?photo(uUnder,v,uUnderFit):vec4(0);
 o=mix(base,vec4(c*t.a,t.a),m);o=mix(o,vec4(uDeep,1.),s);}`;

/** An upload takes 20-30 ms on a mid-range phone: one at a time, between frames. */
const idle = () => new Promise<void>((resolve) => {
  if ('requestIdleCallback' in window) requestIdleCallback(() => resolve(), { timeout: 600 });
  else setTimeout(resolve, 100);
});

export function createCovers() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!context) return null;
  const gl = context;
  const ink = program(gl, 'in vec2 a;out vec2 v;void main(){v=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0,1);}', FRAGMENT);
  const drawQuad = quad(gl);
  const waiting = new Set<Cover>();
  let queue: Promise<unknown> = Promise.resolve();
  let lost = false;
  canvas.addEventListener('webglcontextlost', () => { lost = true; });

  const fit = ({ image, photo }: Cover, box: number) => (photo ? fitOf(box, photo.width / photo.height, getComputedStyle(image).objectFit) : [1, 1]);

  return {
    get lost() {
      return lost;
    },
    /** Downloads and uploads the covers one after another, well before they are on screen. */
    load(cover: Cover, ready?: () => void) {
      if (cover.photo || waiting.has(cover)) return;
      waiting.add(cover);
      cover.image.loading = 'eager';
      queue = queue
        .then(idle)
        .then(() => texture(gl, cover.image))
        .then((photo) => { cover.photo = photo; ready?.(); })
        .catch(() => { /* the plain <img> stays */ });
    },
    /** Draws a shot into the canvas of the card; false while its cover is not ready. */
    paint(f: Frame, target: HTMLCanvasElement, { cover, under, progress, from, seed, hover = 0, at = [0.5, 0.5] }: Shot) {
      const out = target.getContext('2d');
      const width = Math.round(target.clientWidth * f.dpr);
      const height = Math.round(target.clientHeight * f.dpr);
      if (lost || !cover.photo || !out || !width || !height) return false;
      for (const el of [target, canvas]) {
        if (el.width === width && el.height === height) continue;
        el.width = width;
        el.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const box = width / height;
      ink.use({
        uAspect: box, uFit: fit(cover, box), uUnderFit: under ? fit(under, box) : [1, 1], uCover: cover.photo.id, uUnder: (under?.photo ?? cover.photo).id,
        uHasUnder: under?.photo ? 1 : 0, uProgress: progress, uSeed: seed, uHover: hover, uTime: f.time, uFrom: from, uAt: at,
        uInk: f.colors.ink, uWarm: f.colors.ink2, uDeep: f.colors.accent,
      });
      drawQuad();
      out.clearRect(0, 0, width, height);
      out.drawImage(canvas, 0, 0);
      return true;
    },
  };
}

export type Covers = NonNullable<ReturnType<typeof createCovers>>;
