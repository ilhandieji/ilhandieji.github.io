import { parseOBJ } from "./obj.js";
const vs = `
attribute vec3 p,n;
attribute vec2 part;
uniform vec3 rot;
uniform vec2 shape;
varying vec3 N,P;
varying float lit;
void main(){
 vec3 c=cos(rot), s=sin(rot);
 mat3 R=mat3(c.z,s.z,0., -s.z,c.z,0., 0.,0.,1.)*
 mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x)*
 mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y);
 N=R*n;
 P=R*(p+vec3(part.x,0.,part.x==0.?0.:mod(part.x*9.+4.5001,5.)*.46-.92)*shape.y);
 lit=part.y;
 gl_Position=vec4(P.xy*shape.x,-P.z*.28,1.-P.z*.14);
}`;
const fs = `
precision highp float;
varying vec3 N,P;
varying float lit;
uniform vec3 base;
uniform float light;
void main(){
 vec3 n=normalize(N), eye=normalize(vec3(0.,0.,5.)-P);
 vec3 r=reflect(-eye,n);
 float edge=pow(1.-abs(dot(n,eye)),2.);
 float stripe=r.y-.36*r.x+P.y*.31+P.x*.19;
 vec3 blue=vec3(.11,.29,1.);
 vec3 col=base*(.32+.67*max(0.,dot(n,normalize(vec3(.2,.8,.5)))));
 col+=vec3(.4,.55,.96)*smoothstep(.0,1.3,P.y-.55*P.x+.28);
 col+=vec3(.8,.89,1.)*(.57*pow(max(0.,dot(n,normalize(vec3(.37,.49,.79)))),18.)+.69*exp(-abs(stripe-.64)*11.));
 col+=blue*(1.04*pow(max(0.,-r.x),3.)+.75*exp(-abs(stripe+1.24)*5.)+.52*edge);
 col+=vec3(.45,.6,1.)*pow(edge,3.);
 col+=.035*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.545)-.5);
 if(lit>.5)col=vec3(.14,.37,1.)+vec3(.44,.55,.62)*(.52+.48*sin(6.*P.y+P.x));
 gl_FragColor=vec4(col*light,1.);
}`;
export async function mount(stage, options) {
  const canvas = stage.querySelector("canvas"),
    gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return;
  const contact = stage.classList.contains("signature");
  const vertices = parseOBJ(await (await fetch(options.path)).text());
  const prog = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  for (const [name, count, offset] of [
    ["p", 3, 0],
    ["n", 3, 12],
    ["part", 2, 24],
  ]) {
    const i = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, count, gl.FLOAT, false, 32, offset);
  }
  const uniform = (k) => gl.getUniformLocation(prog, k);
  const rot = uniform("rot"),
    shape = uniform("shape");
  gl.uniform3fv(uniform("base"), options.color);
  gl.uniform1f(uniform("light"), options.light);
  let visible = false,
    frame = 0,
    x = 0,
    y = 0,
    spin = 0,
    drag,
    prev = 0;
  const start = performance.now(),
    current = [...options.rotation, 0];
  const reduced = () => document.documentElement.classList.contains("reduce");
  function schedule() {
    if (!frame && visible && !document.hidden)
      frame = requestAnimationFrame(draw);
  }
  function draw(t) {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(48, t - prev);
    prev = t;
    const still = reduced();
    const progress =
      still || contact ? 0 : Math.min(1, Math.max(0, scrollY / innerHeight));
    const expertise = Number(stage.dataset.step || 0);

    const entry =
      still || innerWidth < 700 ? 0 : Math.max(0, 1 - (t - start) / 800) ** 3;
    const [a, b, c] = options.rotation;
    const target = [
      a + y + progress * 0.12,
      b + x + spin + progress * 0.38 + expertise * 0.25 - entry * 0.55,
      c,
      progress * 0.45 + entry * 0.44,
    ];
    current.forEach(
      (v, i) =>
        (current[i] +=
          (target[i] - v) *
          (still || t - start < 50 ? 1 : 1 - Math.exp(-dt * 0.012))),
    );
    const pixels = Math.round(
      canvas.clientWidth *
        Math.min(devicePixelRatio, innerWidth < 700 ? 1.35 : 2),
    );
    if (!pixels) return;
    if (canvas.width !== pixels) {
      canvas.width = canvas.height = pixels;
      gl.viewport(0, 0, pixels, pixels);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(rot, ...current.slice(0, 3));
    gl.uniform2f(
      shape,
      0.785 * options.scale * (1 - progress * 0.2),
      current[3],
    );
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 8);
    stage.classList.add("rendered");
    if (
      !still &&
      (entry > 0 || target.some((v, i) => Math.abs(v - current[i]) > 0.001))
    )
      schedule();
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    schedule();
  }).observe(stage);
  new ResizeObserver(schedule).observe(canvas);
  new MutationObserver(schedule).observe(stage, {
    attributes: true,
    attributeFilter: ["data-step"],
  });
  addEventListener("scroll", schedule, { passive: true });
  document.addEventListener("visibilitychange", schedule);
  window.addEventListener("motionchange", () => {
    x = y = 0;
    schedule();
  });
  window.addEventListener("pointermove", (e) => {
    if (contact || drag || reduced() || e.pointerType !== "mouse") return;
    x = (e.clientX / innerWidth - 0.5) * 0.4;
    y = (e.clientY / innerHeight - 0.5) * 0.36;
    schedule();
  });
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, spin];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      spin = drag[1] + (e.clientX - drag[0]) * 0.012;
      schedule();
    }
  };
  canvas.onlostpointercapture = () => (drag = null);
  if (!contact)
    stage.querySelector("button").onclick = () => {
      spin += reduced() ? 0.4 : Math.PI * 2;
      schedule();
    };
  canvas.onwebglcontextlost = () => {
    visible = false;
    stage.classList.remove("rendered");
  };
}
