// Contact: a folded letter opens on the desk, its question is underlined in ink and a postmark lands
// on it. The text is the real one of the page, laid over the painted paper.
import type { Frame } from './stage.ts';
import { setClass, setStyle } from './dom.ts';
import { NOISE, program, quad } from './gl.ts';
import { clamp, damp, lerp, smooth } from './math.ts';
import { createStroke } from './stroke.ts';

// The letter is light paper with dark ink in both themes (same values as .letter in Contact.astro)
const PAPER = { dark: [0.957, 0.925, 0.867], light: [1, 0.984, 0.949] };
const UNDERLINE = { warm: [0.788, 0.412, 0.227], deep: [0.431, 0.173, 0.086] };
const FOLDED = 3.05; // rad

const DESK = `uniform vec2 uRes,uCenter,uSize;uniform float uTurn;
vec2 desk(vec2 p){float c=cos(uTurn),s=sin(uTurn);return uCenter+vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
vec4 clip(vec2 p,float w){return vec4((p.x/uRes.x*2.-1.)*w,(1.-p.y/uRes.y*2.)*w,0,w);}`;

// Three panels hinged on two folds: uPanel -1 (top), 0 (middle), 1 (bottom)
const SHEET_VS = `in vec2 a;out vec2 v;out float vFold;uniform float uPanel,uFold;${DESK}
void main(){float m=9.,h=uSize.y/3.,y0=uPanel<-.5?-uSize.y*.5-m:(uPanel>.5?h*.5:-h*.5),y1=uPanel<-.5?-h*.5:(uPanel>.5?uSize.y*.5+m:h*.5);
 vec2 p=vec2((a.x-.5)*(uSize.x+m*2.),mix(y0,y1,a.y));v=p;vFold=uFold;
 float hinge=uPanel*h*.5,d=p.y-hinge,z=0.;if(abs(uPanel)>.5){p.y=hinge+d*cos(uFold);z=-abs(d)*sin(uFold);}
 float w=1.+z/1700.;vec2 q=desk(p/w);gl_Position=clip(q,w);}`;
const SHEET_FS = `in vec2 v;in float vFold;out vec4 o;uniform vec2 uSize;uniform vec3 uPaper;uniform float uPanel;${NOISE}
void main(){vec2 h=uSize*.5-abs(v);float d=min(h.x,h.y),n=noise(v*.035)*7.+noise(v*.13)*4.+noise(v*.5)*2.;
 float e=d-n+5.,a=smoothstep(-.6,.8,e);
 float mottled=fbm(v*.006+3.),g=hash(floor(v*1.3)),fibre=noise(vec2(v.x*.03+v.y*.21,v.y*.02-v.x*.17));
 vec3 c=uPaper*(.955+.07*mottled+.022*(g-.5)-.03*smoothstep(.83,.95,fibre));
 float y3=uSize.y/6.,f=min(abs(v.y-y3),abs(v.y+y3));
 c*=1.-.075*exp(-f/2.2)-.03*exp(-f/26.);c+=.03*exp(-abs(f-5.)/3.);        // creases
 c=mix(c,min(c*1.05,1.),smoothstep(7.,0.,e));c*=1.-.1*smoothstep(1.6,0.,e); // deckled edge
 float s=sin(vFold);c*=1.-s*(uPanel<0.?.34:.2);if(cos(vFold)<0.)c*=.86;
 a*=smoothstep(.02,.14,abs(cos(vFold)));                                     // edge-on, a sheet has no width
 o=vec4(c*a,a);}`;

const SHADE_VS = `in vec2 a;out vec2 v;${DESK}void main(){v=(a-.5)*(uSize+220.);gl_Position=clip(desk(v)+vec2(0.,20.),1.);}`;
const SHADE_FS = `in vec2 v;out vec4 o;uniform vec2 uSize;uniform float uAlpha;
void main(){vec2 q=abs(v)-uSize*.5+26.;float d=length(max(q,0.))+min(max(q.x,q.y),0.);float a=pow(1.-smoothstep(-20.,96.,d),2.)*uAlpha;o=vec4(0,0,0,a);}`;

const STAMP_VS = `in vec2 a;out vec2 v;uniform vec4 uStamp;${DESK}
void main(){v=a;float c=cos(uStamp.w),s=sin(uStamp.w);vec2 p=(a-.5)*uStamp.z;p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+uStamp.xy;gl_Position=clip(desk(p),1.);}`;
const STAMP_FS = `in vec2 v;out vec4 o;uniform sampler2D uMark;uniform vec3 uInk;uniform float uAlpha;${NOISE}
void main(){float t=texture(uMark,v).a,w=fbm(v*7.+2.),g=noise(v*95.);
 float a=t*smoothstep(.16,.46,w+.16*g)*(.7+.3*w)*uAlpha;o=vec4(uInk*a,a);}`;

/** The postmark is typeset on a 2D canvas; the shader presses it unevenly into the paper. */
function typesetPostmark(gl: WebGL2RenderingContext, above: string, below: string) {
  const size = 640;
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const x = canvas.getContext('2d');
  if (!x) return null;
  x.translate(size / 2, size / 2);
  x.strokeStyle = x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (const [radius, width] of [[296, 11], [196, 5]] as const) {
    x.lineWidth = width;
    x.beginPath();
    x.arc(0, 0, radius, 0, 7);
    x.stroke();
  }
  const ring = (text: string, side: 1 | -1) => {
    x.font = '600 50px "JetBrains Mono",monospace';
    [...text].forEach((char, i) => {
      x.save();
      x.rotate((i - (text.length - 1) / 2) * (36 / 246) * side);
      x.fillText(char, 0, -246 * side);
      x.restore();
    });
  };
  ring(above, 1);
  ring(below, -1);
  x.font = '900 168px Fraunces,serif';
  x.fillText('ÁQ', 0, -14);
  x.font = '600 42px "JetBrains Mono",monospace';
  x.fillText(String(new Date().getFullYear()), 0, 98);

  const mark = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, mark);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return mark;
}

export function createLetter(gl: WebGL2RenderingContext, section: HTMLElement) {
  const letter = section.querySelector<HTMLElement>('.letter');
  const question = section.querySelector<HTMLElement>('.question');
  const pin = section.querySelector<HTMLElement>('.pin');
  if (!letter || !question || !pin) return null;

  const sheet = program(gl, SHEET_VS, SHEET_FS);
  const shade = program(gl, SHADE_VS, SHADE_FS);
  const stamp = program(gl, STAMP_VS, STAMP_FS);
  const stroke = createStroke(gl);
  const drawQuad = quad(gl);
  let mark: WebGLTexture | null = null;
  Promise.all([document.fonts.load('900 40px Fraunces'), document.fonts.load('600 12px "JetBrains Mono"')])
    .then(() => { mark = typesetPostmark(gl, letter.dataset.markAbove ?? '', letter.dataset.markBelow ?? ''); });

  // Focus may arrive while the letter is still folded: open it
  letter.addEventListener('focusin', () => {
    if (section.getBoundingClientRect().top > 1) section.scrollIntoView({ behavior: 'instant' });
  });

  let landed = 0; // the postmark, 0..1
  let knock = 0; // the desk shakes when it lands
  let inked = 0; // the underline, 0..1

  return (f: Frame, rect: DOMRect) => {
    const desk = pin.getBoundingClientRect();
    const size = [letter.offsetWidth, letter.offsetHeight] as const;
    const [width, height] = size;
    const center = [desk.left + letter.offsetLeft + width / 2, desk.top + letter.offsetTop + height / 2];
    // The scroll unfolds it; from there on, time does the rest
    const open = f.paused ? 1 : smooth(f.height * 0.72, f.height * 0.04, rect.top);
    const done = open > 0.97;
    if (f.paused) {
      landed = inked = 1;
      knock = 0;
    } else {
      knock = knock < 0.01 ? 0 : knock * Math.exp(-f.dt * 9);
      const before = landed;
      landed = done ? Math.min(1, landed + f.dt / 0.34) : 0;
      if (before < 1 && landed === 1) knock = 1;
      inked = Math.abs((done ? 1 : 0) - inked) < 0.002 ? (done ? 1 : 0) : damp(inked, done ? 1 : 0, 3, f.dt);
    }
    const turn = lerp(0.075, -0.014, open) + knock * 0.006 * Math.sin(f.time * 60);
    setStyle(letter, 'transform', `rotate(${turn.toFixed(5)}rad)`);
    setClass(letter, 'on', open > 0.9);

    const dark = !document.documentElement.classList.contains('light');
    const shared = { uRes: [f.width, f.height], uCenter: center, uSize: size, uTurn: turn };
    shade.use({ ...shared, uSize: [width, lerp(height / 3, height, open)], uAlpha: dark ? 0.6 : 0.26 });
    drawQuad();
    // Folded panels lie over the middle one, the bottom one last
    sheet.use({ ...shared, uPaper: dark ? PAPER.dark : PAPER.light });
    for (const [panel, fold] of [[0, 0], [-1, (1 - smooth(0.1, 0.62, open)) * FOLDED], [1, (1 - smooth(0.42, 1, open)) * FOLDED]] as const) {
      sheet.set({ uPanel: panel, uFold: fold });
      drawQuad();
    }
    if (inked > 0.01) {
      const under = question.getBoundingClientRect();
      const thick = Math.max(12, under.height * 0.16);
      stroke.use({
        uRes: [f.width, f.height], uBox: [under.left, under.bottom - thick * 0.9, under.width, thick], uLength: under.width, uHead: (under.width + 10) * inked,
        uDry: 0.16, uSeed: 3.3, uAlpha: 1, uWarm: UNDERLINE.warm, uDeep: UNDERLINE.deep,
      });
      drawQuad();
    }
    if (mark && landed > 0) {
      const across = clamp(width * 0.23, 104, 210);
      stamp.use({
        ...shared, uMark: mark, uInk: UNDERLINE.deep, uAlpha: landed * landed * 0.92,
        uStamp: [width / 2 - across * 0.72, -height / 2 + across * (width < 480 ? 0.66 : 0.68), across * lerp(1.9, 1, landed * landed), 0.24],
      });
      drawQuad();
    }
    return knock > 0 || (done ? landed < 1 || inked < 1 : inked > 0);
  };
}
