// Career: one long brush stroke, reloaded with ink at every job. On wide screens the scroll drives it
// sideways through a pinned scene; elsewhere it runs down the page beside the cards.
import { coarse, type Frame } from './stage.ts';
import { setClass, setStyle } from './dom.ts';
import { band, NOISE, program, quad } from './gl.ts';
import { clamp, damp, smooth } from './math.ts';

const SEAL_SEED = 5.3;

// The path of the stroke exists twice, here and in the shaders: the seals must sit on the ink.
const pathY = (x: number, height: number) => height * (0.71 + 0.035 * Math.sin(x * 0.0031 + 0.5) + 0.016 * Math.sin(x * 0.0083 + 2));
const pathX = (s: number, left: number) => left + 6 * Math.sin(s * 0.0071) + 2.5 * Math.sin(s * 0.019);

const INK = `in vec2 v;in float vDry;out vec4 o;uniform float uHead,uStart,uEnd;uniform vec3 uInk,uWarm,uDeep;${NOISE}
void main(){float s=v.x-uStart,t=vDry,e=abs(v.y);
 float n=noise(vec2(v.y*10.+3.,s*.004))*.55+noise(vec2(v.y*42.,s*.009))*.45,g=noise(vec2(v.y*70.,s*.12));
 float dry=mix(.02,.72,smoothstep(.1,.86,t)*(1.-smoothstep(.93,.995,t)));
 float body=smoothstep(dry-.1,dry+.1,n+(1.-e)*.14+(g-.5)*.16);
 float edge=1.-smoothstep(.66,.74,e-n*.24);
 float tip=uHead-e*e*46.-n*90.,front=1.-smoothstep(tip-5.,tip+5.,v.x);
 float a=body*edge*front;
 vec3 c=mix(uWarm,uDeep,smoothstep(0.,1.,s/(uEnd-uStart)));c=mix(c,uInk,smoothstep(150.,0.,uHead-v.x)*.5);
 c*=.82+.3*n+.12*smoothstep(.45,.75,e);o=vec4(c*a,a);}`;

const ACROSS = `in vec2 a;out vec2 v;out float vDry;uniform float uStart,uEnd,uGap,uCam;uniform vec2 uRes;
float py(float x){return uRes.y*(.71+.035*sin(x*.0031+.5)+.016*sin(x*.0083+2.));}
void main(){float x=mix(uStart,uEnd,a.x),w=uRes.y*.062*(.7+.3*sin(x*.0057+1.));
 vec2 n=normalize(vec2(py(x-4.)-py(x+4.),8.));v=vec2(x,a.y);vDry=fract((x-uStart-24.)/uGap);
 vec2 p=vec2(x,py(x))+n*a.y*w;gl_Position=vec4((p.x-uCam)/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0,1);}`;

/** `jobs` cards plus the end of the list are the points where the brush is reloaded. */
const down = (jobs: number) => `in vec2 a;out vec2 v;out float vDry;uniform float uStart,uEnd,uLeft,uCam;uniform float uStops[${jobs + 1}];uniform vec2 uRes;
float px(float s){return uLeft+6.*sin(s*.0071)+2.5*sin(s*.019);}
void main(){float s=mix(uStart,uEnd,a.x),w=17.*(.75+.25*sin(s*.0083+1.)),t=.5;
 for(int i=0;i<${jobs};i++)if(s>=uStops[i]-12.)t=clamp((s-uStops[i]+12.)/(uStops[i+1]-uStops[i]),0.,1.);
 v=vec2(s,a.y);vDry=t;gl_Position=vec4((px(s)+a.y*w)/uRes.x*2.-1.,1.-(s-uCam)/uRes.y*2.,0,1);}`;

const BLOB_VS = `in vec2 a;out vec2 v;uniform vec4 uBox;uniform vec2 uRes;uniform float uCam;
void main(){v=a*2.-1.;vec2 s=uBox.xy+v*uBox.zw;gl_Position=vec4((s.x-uCam)/uRes.x*2.-1.,1.-s.y/uRes.y*2.,0,1);}`;
const BLOB_FS = `in vec2 v;out vec4 o;uniform vec3 uColor;uniform float uSeed,uDrip;${NOISE}
void main(){float a;vec3 k=uColor;
 if(uDrip>.5){float y=v.y*.5+.5,w=mix(.32,.2,y)+.55*smoothstep(.8,.97,y)*sqrt(max(0.,1.-pow((y-.93)/.07,2.)));
  a=1.-smoothstep(w-.14,w,abs(v.x));}
 else{float g=atan(v.y,v.x),r=length(v);vec2 d=vec2(cos(g),sin(g));
  float R=.4+.3*fbm(d*1.25+uSeed)+.24*pow(noise(d*3.1+uSeed*2.),6.);a=1.-smoothstep(R-.012,R,r);
  // satellites thrown by the impact, jittered inside their cells and stretched away from it
  for(int i=0;i<${coarse ? 5 : 9};i++){float f=float(i)+uSeed,z=hash(vec2(f,2.7)),an=6.283*hash(vec2(f,8.1)),rr=.66+.3*z;vec2 n=vec2(cos(an),sin(an)),q=v-n*rr;
   float s=.012+.036*pow(hash(vec2(f,5.3)),2.);a=max(a,1.-smoothstep(s-.012,s,length(vec2(dot(q,n)*.55,dot(q,vec2(-n.y,n.x))))));}
  k*=.9+.16*fbm(v*3.+uSeed)-.16*smoothstep(R-.12,R,r);}
 o=vec4(k*a,a);}`;

const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;

export function createCareer(gl: WebGL2RenderingContext, section: HTMLElement) {
  const pin = section.querySelector<HTMLElement>('.pin');
  const track = section.querySelector<HTMLElement>('.track');
  const stats = section.querySelector<HTMLElement>('.stats');
  if (!pin || !track || !stats) return null;
  const jobs = [...track.querySelectorAll<HTMLElement>('.job')].flatMap((el) => {
    const seal = el.querySelector<HTMLElement>('.seal');
    return seal ? [{ el, seal, at: 0 }] : [];
  });

  const across = program(gl, ACROSS, INK);
  const downwards = program(gl, down(jobs.length), INK);
  const blob = program(gl, BLOB_VS, BLOB_FS);
  const stroke = band(gl, 600);
  const drawQuad = quad(gl);

  let pinned = false;
  let head = 0;
  // Pinned scene: spacing of the jobs, ends of the stroke and total length, in px along the track
  let gap = 0;
  let start = 0;
  let end = 0;
  let length = 0;

  function layout({ width, height }: Frame) {
    if (!pin || !track || !stats) return;
    const wasPinned = pinned;
    pinned = getComputedStyle(pin).position === 'sticky';
    if (pinned !== wasPinned) {
      head = 0;
      setStyle(track, 'transform', '');
      setStyle(stats, 'transform', '');
    }
    if (!pinned) {
      for (const { el } of jobs) setStyle(el, 'transform', '');
      for (const job of jobs) job.at = job.el.offsetTop + 32;
      start = (jobs[0]?.at ?? 0) - 46;
      end = track.offsetHeight;
      return;
    }
    gap = clamp(width * 0.34, 340, 520);
    start = width * 0.17;
    end = start + gap * jobs.length;
    length = end + width * 0.62;
    jobs.forEach((job, i) => {
      job.at = start + i * gap + 34;
      setStyle(job.el, 'transform', `translate(${job.at - 44}px, ${pathY(job.at, height) - 84 - job.el.offsetHeight}px)`);
    });
    setStyle(stats, 'transform', `translate(${end + 60}px, ${height * 0.5}px)`);
  }

  const inks = ({ colors }: Frame, i: number) => (i % 2 ? colors.accent : colors.ink2);

  function drawAcross(f: Frame, rect: DOMRect, progress: number) {
    if (!track || !stats) return false;
    // The first job is painted while the section enters, so it never opens on an empty frame
    const goal = start - 40 + 300 * smooth(f.height, 0, rect.top) + (end - start - 260) * clamp(progress * 1.12);
    head = f.paused || Math.abs(goal - head) > 3000 ? goal : damp(head, goal, 7, f.dt);
    if (Math.abs(goal - head) < 0.5) head = goal;
    const cam = clamp(head - f.width * 0.64 + smooth(0.86, 1, progress) * f.width, 0, length - f.width);

    // The scene travels with its section while it enters and leaves the viewport
    const off = rect.top > 0 ? rect.top : Math.min(0, rect.bottom - f.height);
    const { dpr } = f;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, Math.max(0, -off) * dpr, f.width * dpr, Math.max(0, f.height - Math.abs(off)) * dpr);
    gl.viewport(0, -off * dpr, f.width * dpr, f.height * dpr);
    const shared = { uRes: [f.width, f.height], uCam: cam };
    across.use({ ...shared, uStart: start - 20, uEnd: end, uHead: head, uGap: gap, uInk: f.colors.ink, uWarm: f.colors.ink2, uDeep: f.colors.accent });
    stroke();
    blob.use(shared);
    jobs.forEach(({ el, seal, at }, i) => {
      const on = head - at;
      const grown = easeOut(on / 260);
      const y = pathY(at, f.height);
      setClass(el, 'on', on > -30);
      setClass(seal, 'on', on > 40);
      setStyle(seal, 'transform', `scale(${(0.4 + 0.6 * grown).toFixed(3)})`);
      if (grown <= 0) return;
      blob.set({ uColor: inks(f, i) });
      for (let j = 0; j < 3; j++) {
        const drip = f.height * (0.03 + (((i * 7 + j * 5) % 9) / 9) * 0.06) * smooth(120 + j * 90, 760 + j * 160, on);
        if (drip <= 2) continue;
        blob.set({ uDrip: 1, uBox: [at + (j - 1) * 30 + ((i * 17 + j * 29) % 23) - 8, y + 38 + drip / 2, 7 - j, drip / 2 + 8] });
        drawQuad();
      }
      blob.set({ uSeed: i * SEAL_SEED, uDrip: 0, uBox: [at, y, 111 * grown, 111 * grown] });
      drawQuad();
    });
    gl.disable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

    setClass(stats, 'on', head > end - 80);
    setStyle(track, 'transform', `translate3d(${(-cam).toFixed(1)}px, 0, 0)`);
    return head !== goal;
  }

  function drawDown(f: Frame) {
    if (!track || !stats) return false;
    const box = track.getBoundingClientRect();
    const left = box.left + 34;
    const goal = f.paused ? end : clamp(f.height * 0.68 - box.top, start, end);
    head = f.paused || Math.abs(goal - head) > 1500 ? goal : damp(head, goal, 9, f.dt);
    if (Math.abs(goal - head) < 0.5) head = goal;
    const uRes = [f.width, f.height];
    downwards.use({ uRes, uCam: -box.top, uStart: start, uEnd: end, uHead: head, uLeft: left, uStops: [...jobs.map((job) => job.at), end], uInk: f.colors.ink, uWarm: f.colors.ink2, uDeep: f.colors.accent });
    stroke();
    blob.use({ uRes, uCam: 0, uDrip: 0 });
    jobs.forEach(({ el, seal, at }, i) => {
      const y = at + box.top;
      const on = head - at;
      const grown = easeOut((on + 30) / 130);
      setClass(el, 'on', f.paused || y < f.height * 0.84);
      setClass(seal, 'on', on > -6);
      setStyle(seal, 'transform', `translateX(${pathX(at, 2).toFixed(1)}px) scale(${(0.5 + 0.5 * grown).toFixed(3)})`);
      if (grown <= 0 || y < -120 || y > f.height + 120) return;
      blob.set({ uColor: inks(f, i), uSeed: i * SEAL_SEED, uBox: [pathX(at, left), y, 88 * grown, 88 * grown] });
      drawQuad();
    });
    setClass(stats, 'on', f.paused || stats.getBoundingClientRect().top < f.height * 0.9);
    return head !== goal;
  }

  return {
    layout,
    draw: (f: Frame, rect: DOMRect, progress: number) => (pinned ? drawAcross(f, rect, progress) : drawDown(f)),
  };
}
