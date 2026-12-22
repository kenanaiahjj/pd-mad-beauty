"use client";

import { useEffect, useRef } from "react";

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

/* Bends the page a few times, then colours it by where each point ended up. That is what makes folds instead of blobs. */
const FRAGMENT = `precision highp float;
uniform vec2 size;uniform float t;
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec2 p=vec2((uv.x-.5)*size.x/size.y,uv.y-.5)*2.3+vec2(.35,.1);
  for(float i=1.;i<4.;i++){
    p.x+=.62/i*sin(i*1.55*p.y+t+i*1.7);
    p.y+=.52/i*cos(i*1.35*p.x-t*.8+i*.9);
  }
  float fold=.5+.5*sin(p.x*1.9+p.y*1.25);
  float cross=.5+.5*sin(p.y*1.9-p.x*.6+1.3+t*.4);
  vec3 rose=vec3(.77,.22,.4),pink=vec3(.91,.56,.66),pale=vec3(.985,.89,.9),blush=vec3(.965,.77,.8);
  /* Keep it deeper behind the white logo and headline. */
  vec2 m=(uv-vec2(.5,.565))/vec2(.62,.215);
  float quiet=exp(-pow(dot(m,m),1.6));
  fold*=1.-quiet*.62;cross*=1.-quiet*.3;
  vec3 c=mix(rose,pink,smoothstep(.1,.66,fold));
  c=mix(c,blush,smoothstep(.45,.95,cross)*.6);
  c=mix(c,pale,smoothstep(.66,1.,fold)*.95);
  c=mix(c,rose,quiet*.8);
  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  gl_FragColor=vec4(c+(n-.5)/160.,1.);
}`;

/** Slow folds of pink behind the welcome screen. The plain gradient underneath shows if the phone can't draw it. */
export function Silk({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const size = gl.getUniformLocation(program, "size");
    const time = gl.getUniformLocation(program, "t");

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const began = performance.now();
    let frame = 0;
    let last = 0;
    const draw = (at: number) => {
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform1f(time, still.matches ? 0 : ((at - began) / 1000) * 0.07);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.opacity = "1";
    };
    // 30 frames a second is plenty for something this slow, and easier on the battery.
    const loop = (at: number) => {
      if (at - last > 32) {
        last = at;
        draw(at);
      }
      frame = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (still.matches) draw(performance.now());
      else frame = requestAnimationFrame(loop);
    };
    // Drawn at half size. It is all soft colour, so nothing is lost.
    const resize = new ResizeObserver(() => {
      canvas.width = Math.max(1, Math.round(canvas.clientWidth / 2));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight / 2));
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw(performance.now());
    });
    resize.observe(canvas);
    still.addEventListener("change", start);
    start();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      still.removeEventListener("change", start);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={className} style={{ opacity: 0 }} />;
}
