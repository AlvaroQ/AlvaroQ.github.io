// A thin WebGL2 layer for the stage scenes: programs, meshes and textures.
import { coarse } from './stage.ts';

type Uniform = number | readonly number[] | WebGLTexture;
type Uniforms = Record<string, Uniform>;

/** Value noise and fbm shared by every ink shader; phones use fewer octaves. */
export const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<${coarse ? 3 : 5};i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;

/** Compiles a program whose vertex attribute is `a`. Uniforms are set by the shape of their value. */
export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const id = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('WebGL2 shader not created');
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
    gl.attachShader(id, shader);
  }
  gl.bindAttribLocation(id, 0, 'a');
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(id) ?? 'link');

  // Drivers finish compiling on the first draw: do it now, invisibly, not in the middle of a scroll.
  gl.useProgram(id);
  gl.colorMask(false, false, false, false);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.colorMask(true, true, true, true);

  const locations = new Map<string, WebGLUniformLocation | null>();
  const units = new Map<string, number>();
  const set = (uniforms: Uniforms) => {
    for (const [name, value] of Object.entries(uniforms)) {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(id, name));
      const at = locations.get(name);
      if (!at) continue;
      if (typeof value === 'number') gl.uniform1f(at, value);
      else if (value instanceof WebGLTexture) {
        const unit = units.get(name) ?? units.size;
        units.set(name, unit);
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, value);
        gl.uniform1i(at, unit);
      } else if (value.length === 2) gl.uniform2fv(at, value);
      else if (value.length === 3) gl.uniform3fv(at, value);
      else if (value.length === 4) gl.uniform4fv(at, value);
      else gl.uniform1fv(at, value); // a list of floats
    }
  };
  return {
    set,
    use(uniforms: Uniforms) {
      gl.useProgram(id);
      set(uniforms);
    },
  };
}

function mesh(gl: WebGL2RenderingContext, data: Float32Array<ArrayBuffer>, size: number, mode: number) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
  return () => {
    gl.bindVertexArray(vao);
    gl.drawArrays(mode, 0, data.length / size);
  };
}

/** Unit square, `a` in 0..1. */
export const quad = (gl: WebGL2RenderingContext) => mesh(gl, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2, gl.TRIANGLE_STRIP);

/** Band of `n` segments: a.x runs 0..1 along it, a.y is -1 or 1 across. */
export const band = (gl: WebGL2RenderingContext, n: number) =>
  mesh(gl, new Float32Array(Array.from({ length: n + 1 }, (_, i) => [i / n, -1, i / n, 1]).flat()), 2, gl.TRIANGLE_STRIP);

/** One point per four floats. */
export const points = (gl: WebGL2RenderingContext, data: number[]) => mesh(gl, new Float32Array(data), 4, gl.POINTS);

/** Uploads an image the page already loaded: the CSP rules out fetch() and blob: URLs. */
export async function texture(gl: WebGL2RenderingContext, image: HTMLImageElement, options?: ImageBitmapOptions) {
  await image.decode();
  const bitmap = await createImageBitmap(image, options);
  const id = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, id);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return { id, ...size };
}
