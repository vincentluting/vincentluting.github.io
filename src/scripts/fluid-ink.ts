/*
 * <fluid-ink> — sumi ink moving through water on paper, behind the home page hero.
 *
 * The fluid solver (splat, vorticity confinement, Jacobi pressure solve,
 * advection) is adapted from astro-sumi by kpab
 * (https://github.com/kpab/astro-sumi, MIT License, Copyright (c) 2026 kpab).
 *
 * What this version adds, to make it read as ink painting rather than smoke:
 *   • Two pigments. The dye texture holds sumi ink in R and vermilion in G.
 *   • Ink tone. Thin washes are cool and grey, dense ink goes deep black, and
 *     pigment pools at the edge of a wash the way it does when ink dries.
 *   • Paper. A paper texture (fibres, tooth, wicking) is rendered once; the
 *     ink granulates into its tooth and creeps a little along its fibres.
 *   • A composed opening. A few soft drops bloom one after another in the open
 *     sky above the greeting, then the water comes to rest. After that only
 *     the visitor adds ink: a click drops some, every fourth one vermilion.
 *   • Clean paper under the text. data-text names the greeting; behind it the
 *     ink thins out to almost nothing, wherever the block stands.
 *   • The canvas is transparent, so the static mountains and the paper under
 *     it stay visible; only the ink is drawn.
 *   • A hidden painting. Moving the cursor works like a wet brush: its trail
 *     uncovers a painting that lies under the paper (Huang Gongwang, "Dwelling
 *     in the Fuchun Mountains", 1350, public domain), with a ragged, fibrous
 *     edge and a faint tide line of wash. The trail is carried by the water
 *     and closes again after a few seconds. During the opening the water
 *     uncovers one glimpse of it on its own, in the sky above the greeting.
 *     The dye's B channel holds this reveal.
 *   • On the page layer (data-mode="page") the painting opens across the
 *     hero band and in the margins beside the content, never under the
 *     reading text further down (data-band names the hero).
 *
 * It follows the site's motion toggle (html[data-motion]) and the OS
 * reduced-motion setting, and does not start on small screens or without
 * WebGL2; the static mountains underneath are the whole picture then.
 */

const VERTEX = `attribute vec2 aPos;varying vec2 vUv;void main(){vUv=aPos*.5+.5;gl_Position=vec4(aPos,0.,1.);}`;

const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return v;}`;

const FRAGMENT = {
  splat: `precision highp float;varying vec2 vUv;uniform sampler2D uTarget;uniform float uAspect,uRadius;uniform vec2 uPoint;uniform vec3 uColor;void main(){vec2 p=vUv-uPoint;p.x*=uAspect;float s=exp(-dot(p,p)/uRadius);vec3 v=texture2D(uTarget,vUv).xyz+s*uColor;v.z=min(v.z,1.2);gl_FragColor=vec4(v,1.);}`,
  advect: `precision highp float;varying vec2 vUv;uniform sampler2D uVel,uSrc;uniform vec2 uTexel;uniform float uDt,uDiss,uDissB;void main(){vec2 c=vUv-uDt*texture2D(uVel,vUv).xy*uTexel;vec4 v=texture2D(uSrc,c);gl_FragColor=vec4(v.xy*uDiss,v.z*uDissB,v.w*uDiss);}`,
  divergence: `precision highp float;varying vec2 vUv;uniform sampler2D uVel;uniform vec2 uTexel;void main(){float L=texture2D(uVel,vUv-vec2(uTexel.x,0.)).x;float R=texture2D(uVel,vUv+vec2(uTexel.x,0.)).x;float B=texture2D(uVel,vUv-vec2(0.,uTexel.y)).y;float T=texture2D(uVel,vUv+vec2(0.,uTexel.y)).y;gl_FragColor=vec4(.5*(R-L+T-B),0.,0.,1.);}`,
  curl: `precision highp float;varying vec2 vUv;uniform sampler2D uVel;uniform vec2 uTexel;void main(){float L=texture2D(uVel,vUv-vec2(uTexel.x,0.)).y;float R=texture2D(uVel,vUv+vec2(uTexel.x,0.)).y;float B=texture2D(uVel,vUv-vec2(0.,uTexel.y)).x;float T=texture2D(uVel,vUv+vec2(0.,uTexel.y)).x;gl_FragColor=vec4(.5*(R-L-T+B),0.,0.,1.);}`,
  vorticity: `precision highp float;varying vec2 vUv;uniform sampler2D uVel,uCurl;uniform vec2 uTexel;uniform float uDt,uEps;void main(){float L=texture2D(uCurl,vUv-vec2(uTexel.x,0.)).x;float R=texture2D(uCurl,vUv+vec2(uTexel.x,0.)).x;float B=texture2D(uCurl,vUv-vec2(0.,uTexel.y)).x;float T=texture2D(uCurl,vUv+vec2(0.,uTexel.y)).x;float C=texture2D(uCurl,vUv).x;vec2 f=vec2(abs(T)-abs(B),abs(L)-abs(R));f/=length(f)+1e-4;f*=uEps*C;vec2 v=texture2D(uVel,vUv).xy+f*uDt;gl_FragColor=vec4(v,0.,1.);}`,
  pressure: `precision highp float;varying vec2 vUv;uniform sampler2D uPre,uDiv;uniform vec2 uTexel;void main(){float L=texture2D(uPre,vUv-vec2(uTexel.x,0.)).x;float R=texture2D(uPre,vUv+vec2(uTexel.x,0.)).x;float B=texture2D(uPre,vUv-vec2(0.,uTexel.y)).x;float T=texture2D(uPre,vUv+vec2(0.,uTexel.y)).x;float d=texture2D(uDiv,vUv).x;gl_FragColor=vec4((L+R+B+T-d)*.25,0.,0.,1.);}`,
  gradient: `precision highp float;varying vec2 vUv;uniform sampler2D uPre,uVel;uniform vec2 uTexel;void main(){float L=texture2D(uPre,vUv-vec2(uTexel.x,0.)).x;float R=texture2D(uPre,vUv+vec2(uTexel.x,0.)).x;float B=texture2D(uPre,vUv-vec2(0.,uTexel.y)).x;float T=texture2D(uPre,vUv+vec2(0.,uTexel.y)).x;vec2 v=texture2D(uVel,vUv).xy-.5*vec2(R-L,T-B);gl_FragColor=vec4(v,0.,1.);}`,
  /* Rendered once per canvas size: R = long fibres, G = fine tooth, BA = wicking offset. */
  paper: `precision highp float;varying vec2 vUv;uniform float uAspect;${NOISE}void main(){vec2 p=vUv*vec2(uAspect,1.);float fib=fbm(p*vec2(7.,80.));float tooth=fbm(p*240.);vec2 w=vec2(fbm(p*vec2(3.,26.)+3.),fbm(p*vec2(3.,26.)+11.))-.5;gl_FragColor=vec4(fib,tooth,w);}`,
  /* The painting. Output is premultiplied alpha: only ink is drawn. */
  display: `precision highp float;varying vec2 vUv;uniform sampler2D uDye,uPaper,uPainting;uniform vec3 uInk,uWash,uRed,uSilk;uniform vec2 uTexel,uCrop;uniform float uDither,uOpacity,uAspect,uTime,uHasPainting,uPaintOpacity,uPan;uniform vec4 uKeep,uText;uniform vec2 uEdge;
${NOISE}
void main(){
  vec4 pa=texture2D(uPaper,vUv);
  vec2 uv=vUv+pa.ba*uTexel*5.;
  vec2 d=texture2D(uDye,uv).rg;
  vec2 e=uTexel*2.;
  float kL=texture2D(uDye,uv-vec2(e.x,0.)).r,kR=texture2D(uDye,uv+vec2(e.x,0.)).r;
  float kB=texture2D(uDye,uv-vec2(0.,e.y)).r,kT=texture2D(uDye,uv+vec2(0.,e.y)).r;
  float edge=length(vec2(kR-kL,kT-kB));
  float gran=mix(.62,1.38,pa.g)*mix(.86,1.14,pa.r);
  float dens=d.r*gran+edge*1.3;
  float t=1.-exp(-dens*2.3);
  vec3 ink=mix(uWash,uInk,smoothstep(.12,.8,t));
  float a=t*.94;
  float r=1.-exp(-d.g*gran*2.8);
  vec3 col=uRed*r+ink*a*(1.-r);
  float alpha=r+a*(1.-r);
  // The greeting stands on clean paper: behind the text (uText: left, right,
  // bottom, top) the ink thins out to almost nothing. The edge is wide and a
  // little uneven, so it reads as drier paper and never as a box.
  float jitter=(pa.b+pa.a)*.06;
  float column=smoothstep(uText.x-.08,uText.x,vUv.x+jitter)*(1.-smoothstep(uText.y-.04,uText.y+.06,vUv.x+jitter));
  column*=smoothstep(uText.z-.1,uText.z,vUv.y+jitter)*(1.-smoothstep(uText.w,uText.w+.12,vUv.y+jitter));
  float keep=1.-column*.9;
  col*=keep*uOpacity;alpha*=keep*uOpacity;

  // The hidden painting, uncovered where the brush (dye B) has passed. The
  // edge is pushed around by moving brush grain so it reads as a wet brush
  // on fibrous paper, never as a soft circle.
  if(uHasPainting>.5){
    vec2 q=vUv*vec2(uAspect,1.);
    float g1=n(q*21.+vec2(uTime*.05,-uTime*.03))*.6+n(q*47.+7.2)*.4;
    float g2=n(q*21.+31.7+vec2(uTime*.05,-uTime*.03))*.6+n(q*47.+19.4)*.4;
    float rv=texture2D(uDye,uv+(vec2(g1,g2)-.5)*uTexel*16.).b;
    if(rv>.01){
      float th=.11+g1*.1;
      float open=smoothstep(th*.78,th*1.18,rv);
      // Pigment pools just outside the opening, like the tide line of a wash.
      float rim=max(0.,smoothstep(th*.42,th*.8,rv)-open);
      // uPan slides a long handscroll sideways (0 = its right end, 1 = its left).
      float L=texture2D(uPainting,vec2(vUv.x*uCrop.x+uPan*(1.-uCrop.x),(vUv.y-.5)*uCrop.y+.5)).r;
      float pig=(1.-smoothstep(.3,.84,L))*open;
      float silkA=open*.035;
      vec3 pc=uSilk*silkA;float pa2=silkA;
      pc=uInk*pig*.94+pc*(1.-pig*.94);pa2=pig*.94+pa2*(1.-pig*.94);
      float rimA=rim*.3*gran;
      pc=uWash*rimA+pc*(1.-rimA);pa2=rimA+pa2*(1.-rimA);
      // Behind the text the painting stays a little softer, but never hidden.
      float k=(1.-column*.6)*uPaintOpacity;
      // Page layer: the painting may open across the hero band (above uKeep.z)
      // and in the margins outside the content column (uKeep.x to uKeep.y),
      // never under the reading text below the hero. The edges are soft and
      // follow the paper fibres, so the boundary reads as a wash, not a line.
      if(uKeep.w>.5){
        float jx=(pa.r-.5)*uEdge.x;
        float inside=smoothstep(uKeep.x-uEdge.x,uKeep.x,vUv.x+jx)*(1.-smoothstep(uKeep.y,uKeep.y+uEdge.x,vUv.x+jx));
        float band=smoothstep(uKeep.z-uEdge.y,uKeep.z+uEdge.y,vUv.y+(pa.r-.5)*uEdge.y);
        k*=max(1.-inside,band);
      }
      col+=pc*k*(1.-alpha);alpha+=pa2*k*(1.-alpha);
    }
  }
  alpha=clamp(alpha+(h(vUv*vec2(1441.,911.))-.5)*uDither*step(.004,alpha),0.,1.);
  gl_FragColor=vec4(col,alpha);
}`,
} as const;

type ProgramName = keyof typeof FRAGMENT;
type Rgb = [number, number, number];

interface Fbo {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
  texel: [number, number];
  attach(unit: number): number;
}

interface DoubleFbo {
  readonly read: Fbo;
  readonly write: Fbo;
  swap(): void;
  texel: [number, number];
  width: number;
  height: number;
}

interface Program {
  handle: WebGLProgram;
  use(): void;
  uniform(name: string): WebGLUniformLocation | null;
}

interface Splat {
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** sumi ink added */
  ink: number;
  /** vermilion added */
  red: number;
  /** how far the hidden painting is uncovered */
  reveal: number;
  /** size, 1 = default */
  size: number;
}

function parseCssColor(value: string, fallback: Rgb): Rgb {
  const match = value.match(/-?[\d.]+(e-?\d+)?/g);
  if (!match || match.length < 3) return fallback;
  const [r, g, b] = match.slice(0, 3).map(Number);
  // getComputedStyle returns rgb() in 0–255 for every browser we target.
  return [r / 255, g / 255, b / 255];
}

const random = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * The opening, drop by drop. The greeting and the portrait stand on the
 * bottom edge of the hero, so the ink has the open sky above them: `height`
 * runs from 0, just above the text, to 1, the top edge. Composed rather than
 * random, so every visit opens on a good picture; only the bloom differs.
 */
const OPENING = [
  { x: 0.71, height: 0.4, amount: 0.6, at: 500 },
  { x: 0.88, height: 0.55, amount: 0.3, at: 2900 },
  { x: 0.61, height: 0.5, amount: 0.3, at: 5400 },
] as const;
/** When the water uncovers a glimpse of the hidden painting, in ms. */
const GLIMPSE_AT = 1500;
/**
 * Where it does so: along the wooded slope near the right end of the scroll.
 * Both ends are measured from that end, in heights of the painting.
 */
const SLOPE = { from: 1.58, to: 1.02 } as const;
/** The water may come to rest once the opening is over … */
const OPENING_FOR = 6000;
/** … and nothing has touched it for this long: every trail has closed by then. */
const SETTLE = 5500;
const SMALL_SCREEN = "(max-width: 1023px)";

class FluidInk extends HTMLElement {
  private frameHandle = 0;
  private startHandle = 0;
  private idle = false;
  private observers: { disconnect(): void }[] = [];
  private cleanups: (() => void)[] = [];
  private booted = false;
  private started = false;
  private paused = false;
  /** Restarts the frame loop after it went to sleep (off-screen, hidden tab, idle). */
  private wake: () => void = () => {};

  /** Weak laptops and data-saver mode keep the static picture. */
  private static lowPower(): boolean {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || Boolean(nav.connection?.saveData);
  }

  connectedCallback(): void {
    if (this.booted) return;
    this.booted = true;

    // Follow the site's motion toggle. Turning motion off hides the canvas
    // (CSS) and stops the frame loop; turning it on boots or resumes it.
    const onMotion = (event: Event) => {
      const on = (event as CustomEvent<string>).detail === "on";
      this.paused = !on;
      if (on && !this.started && !window.matchMedia(SMALL_SCREEN).matches && !FluidInk.lowPower()) this.schedule();
      if (on) this.wake();
    };
    window.addEventListener("motionchange", onMotion);
    this.cleanups.push(() => window.removeEventListener("motionchange", onMotion));

    // On phones the hero is one column of text, so the ink would sit right
    // behind it; the mountains are enough there, and it saves battery.
    if (window.matchMedia(SMALL_SCREEN).matches || FluidInk.lowPower()) return;

    if (document.documentElement.dataset.motion === "off") {
      this.paused = true;
      return;
    }
    this.schedule();
  }

  private schedule(): void {
    this.started = true;
    // Compiling the programs is main-thread work; wait until the page has
    // settled so it never competes with the first paint.
    const idle: typeof window.requestIdleCallback | undefined = window.requestIdleCallback;
    if (idle) {
      this.idle = true;
      this.startHandle = idle(() => this.boot(), { timeout: 1500 });
    } else {
      this.startHandle = window.setTimeout(() => this.boot(), 250);
    }
  }

  private boot(): void {
    if (!this.isConnected) return;

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "width:100%;height:100%;display:block";

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    this.appendChild(canvas);
    gl.getExtension("EXT_color_buffer_float");

    // ---- palette -------------------------------------------------------
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;width:0;height:0;visibility:hidden;pointer-events:none";
    this.appendChild(probe);
    const readColor = (property: string, fallback: Rgb): Rgb => {
      probe.style.color = "";
      probe.style.color = `var(${property})`;
      return parseCssColor(getComputedStyle(probe).color, fallback);
    };

    let ink: Rgb = [0.11, 0.1, 0.08];
    let wash: Rgb = [0.36, 0.42, 0.49];
    let red: Rgb = [0.72, 0.27, 0.18];
    let silk: Rgb = [0.83, 0.76, 0.62];
    let opacity = 1;
    let paintOpacity = 1;
    const readPalette = () => {
      silk = readColor("--ink-silk", silk);
      paintOpacity = Number(getComputedStyle(this).getPropertyValue("--ink-reveal-opacity")) || 1;
      ink = readColor("--ink-pigment", ink);
      wash = readColor("--ink-wash", wash);
      red = readColor("--ink-red", red);
      // Pale ink on a dark page reads as smoke if it is as strong as black ink on paper.
      opacity = Number(getComputedStyle(this).getPropertyValue("--ink-opacity")) || 1;
    };
    readPalette();
    // Ink that has settled keeps its last frame; paint it again in the new colours.
    let repaint = false;
    const themeObserver = new MutationObserver(() => {
      readPalette();
      repaint = true;
      this.wake();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    this.observers.push(themeObserver);

    // ---- gl plumbing ---------------------------------------------------
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const compile = (source: string, type: number): WebGLShader => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };

    const link = (fragment: string): Program => {
      const program = gl.createProgram()!;
      gl.attachShader(program, compile(VERTEX, gl.VERTEX_SHADER));
      gl.attachShader(program, compile(fragment, gl.FRAGMENT_SHADER));
      gl.linkProgram(program);
      const position = gl.getAttribLocation(program, "aPos");
      const cache = new Map<string, WebGLUniformLocation | null>();
      return {
        handle: program,
        use() {
          gl.useProgram(program);
          gl.bindBuffer(gl.ARRAY_BUFFER, quad);
          gl.enableVertexAttribArray(position);
          gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        },
        uniform(name) {
          if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
          return cache.get(name) ?? null;
        },
      };
    };

    const programs = {} as Record<ProgramName, Program>;
    for (const name of Object.keys(FRAGMENT) as ProgramName[]) programs[name] = link(FRAGMENT[name]);

    // ---- the hidden painting --------------------------------------------
    // Loaded after the simulation has started, at low priority; until it has
    // decoded, the brush simply does not uncover anything.
    let painting: WebGLTexture | null = null;
    let paintingAspect = 1;
    const paintingSrc = this.dataset.painting;
    if (paintingSrc) {
      const image = new Image();
      image.decoding = "async";
      (image as HTMLImageElement & { fetchPriority?: string }).fetchPriority = "low";
      image.src = paintingSrc;
      image
        .decode()
        .then(() => {
          if (!this.isConnected) return;
          const texture = gl.createTexture()!;
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          paintingAspect = image.naturalWidth / image.naturalHeight;
          painting = texture;
        })
        .catch(() => {});
    }

    // Where supported, the driver compiles in the background and we poll.
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const compiling = Object.values(programs);
    let compiled = !parallel;
    const programsReady = () =>
      compiling.every((program) => gl.getProgramParameter(program.handle, parallel!.COMPLETION_STATUS_KHR));

    const createFbo = (width: number, height: number): Fbo => {
      const texture = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
      const framebuffer = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return {
        texture,
        framebuffer,
        width,
        height,
        texel: [1 / width, 1 / height],
        attach(unit) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          return unit;
        },
      };
    };

    const createDoubleFbo = (width: number, height: number): DoubleFbo => {
      let front = createFbo(width, height);
      let back = createFbo(width, height);
      return {
        get read() {
          return front;
        },
        get write() {
          return back;
        },
        swap() {
          [front, back] = [back, front];
        },
        texel: [1 / width, 1 / height],
        width,
        height,
      };
    };

    let velocity: DoubleFbo;
    let dye: DoubleFbo;
    let divergence: Fbo;
    let curl: Fbo;
    let pressure: DoubleFbo;
    let paper: Fbo | null = null;
    let aspect = 1;

    // The solve runs at a fixed resolution; fluid is low frequency.
    const initSimulation = (ratio: number) => {
      const velocityRows = 160;
      const dyeRows = 640;
      velocity = createDoubleFbo(Math.round(velocityRows * ratio), velocityRows);
      dye = createDoubleFbo(Math.round(dyeRows * ratio), dyeRows);
      divergence = createFbo(velocity.width, velocity.height);
      curl = createFbo(velocity.width, velocity.height);
      pressure = createDoubleFbo(velocity.width, velocity.height);
    };

    const blit = (target: Fbo | null) => {
      if (target) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
        gl.viewport(0, 0, target.width, target.height);
      } else {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const renderPaper = () => {
      paper = createFbo(canvas.width, canvas.height);
      programs.paper.use();
      gl.uniform1f(programs.paper.uniform("uAspect"), aspect);
      blit(paper);
    };

    // ---- splats --------------------------------------------------------
    const strength = Number(this.dataset.strength ?? "1") || 1;
    // The block of text that stays on clean paper, in canvas uv (y up): left,
    // right, bottom, top. Without one, a box far outside the canvas.
    const text = this.dataset.text ? document.querySelector<HTMLElement>(this.dataset.text) : null;
    const textBox = (): [number, number, number, number] => {
      if (!text) return [9, 9, 9, 9];
      const host = this.getBoundingClientRect();
      const box = text.getBoundingClientRect();
      const x = (value: number) => (value - host.left) / host.width;
      const y = (value: number) => 1 - (value - host.top) / host.height;
      return [x(box.left), x(box.right), y(box.bottom), y(box.top)];
    };
    /**
     * How far the scroll is already unrolled at the top of the page, in heights
     * of the painting. A narrow window shows less of it, so it starts a little
     * further in: the slope then still crosses the sky above the greeting.
     */
    const unrolled = () => Math.max(0, SLOPE.to - 0.63 * aspect);
    /** The open sky above the text, from just above it to the top edge. */
    const sky = (): [number, number] => [Math.min(textBox()[3] + 0.08, 0.88), 0.97];
    const skyAt = (height: number) => {
      const [floor, top] = sky();
      return floor + (top - floor) * height;
    };
    // "page": a fixed layer behind the whole page that only holds the hidden
    // painting. It listens to the pointer everywhere, paints no ink of its
    // own, and slides the handscroll along as the page scrolls.
    const pageMode = this.dataset.mode === "page";
    // On the page layer, data-band names the hero: the painting may open
    // across that band and in the margins beside its content box (the content
    // column of the whole site), and keeps clear of the column below it.
    const band = pageMode && this.dataset.band ? document.querySelector<HTMLElement>(this.dataset.band) : null;
    const bandEdge = band ? (band.closest<HTMLElement>(".ink") ?? band) : null;
    const queue: Splat[] = [];
    // Splats scheduled for later, so a brush stroke is laid down over time.
    const pending: { at: number; splat: Splat }[] = [];
    // Simulated time in ms. It only runs while frames are drawn and never
    // jumps, so on a slow machine the opening unfolds slower instead of
    // pouring more ink into water that has not moved on yet.
    let elapsed = 0;
    /** When something last touched the water. */
    let touched = 0;

    const splat = (s: Partial<Splat> & { x: number; y: number }, delay = 0) => {
      const full: Splat = { dx: 0, dy: 0, ink: 0, red: 0, reveal: 0, size: 1, ...s };
      if (delay <= 0) queue.push(full);
      else pending.push({ at: elapsed + delay, splat: full });
    };

    const applySplat = (s: Splat) => {
      touched = elapsed;
      const program = programs.splat;
      program.use();
      gl.uniform1f(program.uniform("uAspect"), aspect);
      gl.uniform2f(program.uniform("uPoint"), s.x, s.y);
      // The brush trail adds no motion of its own; skip the velocity pass.
      if (s.dx || s.dy) {
        gl.uniform1i(program.uniform("uTarget"), velocity.read.attach(0));
        gl.uniform1f(program.uniform("uRadius"), 0.002 * s.size);
        gl.uniform3f(program.uniform("uColor"), s.dx, s.dy, 0);
        blit(velocity.write);
        velocity.swap();
      }

      if (s.ink > 0 || s.red > 0 || s.reveal > 0) {
        gl.uniform1i(program.uniform("uTarget"), dye.read.attach(0));
        gl.uniform1f(program.uniform("uRadius"), 0.0012 * s.size);
        gl.uniform3f(program.uniform("uColor"), s.ink * strength, s.red * strength, s.reveal);
        blit(dye.write);
        dye.swap();
      }
    };

    /**
     * A drop of ink landing in water: a dense core that blooms outwards.
     * `energy` is how hard it lands: a click pushes harder than the opening.
     */
    const drop = (x: number, y: number, amount: number, { vermilion = false, energy = 0.7, delay = 0 } = {}) => {
      // Vermilion is used sparingly and stays small, like a seal on a painting.
      const core = vermilion ? { red: amount * 0.7, ink: amount * 0.03 } : { ink: amount * 0.8 };
      const push = vermilion ? energy * 0.4 : energy;
      splat({ x, y, size: vermilion ? 0.8 : 1.5, ...core }, delay);
      const spokes = 9;
      // The push comes over a few frames: all at once, the water breaks up into noise.
      const pushes = 3;
      const turn = random(0, Math.PI * 2);
      for (let i = 0; i < spokes; i++) {
        const a = turn + (i / spokes) * Math.PI * 2;
        // Uneven spokes, so the bloom is never a perfect circle.
        const v = (random(40, 150) * push) / pushes;
        const r = random(0.006, 0.016);
        const jet = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, dx: Math.cos(a) * v, dy: Math.sin(a) * v, size: random(0.28, 0.55) };
        for (let k = 0; k < pushes; k++) {
          splat(k || vermilion ? jet : { ...jet, ink: amount * random(0.03, 0.09) }, delay + 30 + k * 24);
        }
      }
    };

    /**
     * The water uncovers a glimpse of the painting on its own, like a wide
     * wet brush passing over the paper, so visitors see there is something
     * under it. It does not stir the water: the opening stays where it is and
     * dries from its edges, instead of being torn into shreds.
     */
    const glimpse = (x: number, y: number, angle: number, length: number, width: number) => {
      const steps = 48;
      // A splat opens the paper about 1.5 times as far as its own radius.
      const size = Math.pow(width / 3, 2) / 0.0012;
      let a = angle;
      const bend = random(-0.2, 0.2) / steps;
      let px = x;
      let py = y;
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        const pressure = Math.sin(Math.PI * Math.min(1, t * 1.05));
        a += bend;
        px += (Math.cos(a) * length) / steps / aspect;
        py += (Math.sin(a) * length) / steps;
        splat({ x: px, y: py, reveal: 0.2 * pressure + 0.02, size: size * (0.45 + 0.55 * pressure) }, i * 38);
      }
    };

    const opening = () => {
      for (const { x, height, amount, at } of OPENING) {
        drop(x + random(-0.02, 0.02), skyAt(height), amount, { energy: 0.32, delay: at });
      }
    };

    // ---- input ---------------------------------------------------------
    if (window.matchMedia("(pointer: fine)").matches) {
      let last: { x: number; y: number } | null = null;
      // The brush, in canvas pixels, so the trail is resampled evenly however
      // fast the pointer moves and never breaks into dots.
      let brush: { x: number; y: number } | null = null;
      const toUv = (event: PointerEvent) => {
        const rect = this.getBoundingClientRect();
        return { x: (event.clientX - rect.left) / rect.width, y: 1 - (event.clientY - rect.top) / rect.height };
      };
      const onPointerMove = (event: PointerEvent) => {
        const { x, y } = toUv(event);
        if (last) {
          const dx = (x - last.x) * 900;
          const dy = (y - last.y) * 900;
          const speed = Math.min(1, Math.hypot(dx, dy) / 60);
          // Moving the cursor stirs the water and leaves only a faint trail.
          if (speed > 0.01) splat({ x, y, dx, dy, ink: pageMode ? 0 : speed * 0.03, size: 0.7 });
        }
        last = { x, y };
        this.wake();
        if (!paintingSrc) return;

        const rect = this.getBoundingClientRect();
        const px = x * rect.width;
        const py = y * rect.height;
        if (brush) {
          const length = Math.hypot(px - brush.x, py - brush.y);
          // A quick stroke spreads a little wider, like a loaded brush pressed harder.
          const width = (26 + Math.min(1, length / 60) * 10) * (pageMode ? 0.8 : 1);
          const size = Math.pow(width / rect.height, 2) / 0.0012;
          const steps = Math.max(1, Math.ceil(length / 7));
          for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            splat({
              x: (brush.x + (px - brush.x) * t) / rect.width,
              y: (brush.y + (py - brush.y) * t) / rect.height,
              reveal: pageMode ? 0.09 : 0.12,
              size,
            });
          }
        }
        brush = { x: px, y: py };
      };
      const onPointerLeave = () => {
        last = null;
        brush = null;
      };
      let clicks = 0;
      const onPointerDown = (event: PointerEvent) => {
        const target = event.target as Element | null;
        if (target?.closest("a, button, img, h1, p, dl")) return;
        const { x, y } = toUv(event);
        clicks += 1;
        drop(x, y, 0.9, { vermilion: clicks % 4 === 0 });
        this.wake();
      };
      if (pageMode) {
        const ac = new AbortController();
        const opts = { passive: true, signal: ac.signal } as const;
        window.addEventListener("pointermove", (e) => e.pointerType === "mouse" && onPointerMove(e), opts);
        document.documentElement.addEventListener("pointerleave", onPointerLeave, opts);
        window.addEventListener("blur", onPointerLeave, opts);
        // While the brush is open, scrolling slides the scroll underneath it.
        window.addEventListener("scroll", () => this.wake(), opts);
        this.cleanups.push(() => ac.abort());
      } else {
        const host = this.parentElement ?? this;
        host.addEventListener("pointermove", onPointerMove);
        host.addEventListener("pointerleave", onPointerLeave);
        host.addEventListener("pointerdown", onPointerDown);
        this.cleanups.push(() => {
          host.removeEventListener("pointermove", onPointerMove);
          host.removeEventListener("pointerleave", onPointerLeave);
          host.removeEventListener("pointerdown", onPointerDown);
        });
      }
    }

    // ---- frame loop ----------------------------------------------------
    // The loop sleeps (no requestAnimationFrame at all) while the hero is
    // off-screen, the tab is hidden, motion is off, or the water has come to
    // rest after the opening. The last frame stays on screen, so it only
    // stops once the painting has closed again: a trail frozen half open
    // stood behind the greeting like a stain.
    let visible = true;
    const visibility = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? false;
      if (visible) this.wake();
    });
    visibility.observe(this);
    this.observers.push(visibility);
    const onVisibility = () => {
      if (!document.hidden) this.wake();
    };
    document.addEventListener("visibilitychange", onVisibility);
    this.cleanups.push(() => document.removeEventListener("visibilitychange", onVisibility));

    const resize = (): boolean => {
      const rect = this.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      // Capping the pixel ratio is the single biggest win on laptops.
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const width = Math.round(rect.width * dpr);
      const height = Math.round(rect.height * dpr);
      aspect = rect.width / rect.height;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        if (!velocity) initSimulation(Math.max(0.4, Math.min(3.2, aspect)));
        renderPaper();
      }
      return true;
    };

    let opened = false;
    let glimpsed = false;
    let lastFrame = performance.now();

    const frame = (now: number) => {
      this.frameHandle = 0;

      if (!compiled) {
        lastFrame = now;
        this.frameHandle = requestAnimationFrame(frame);
        if (programsReady()) compiled = true;
        return;
      }

      if (this.paused || !visible || document.hidden) return;
      const still = !queue.length && elapsed > OPENING_FOR && elapsed - touched > SETTLE;
      if (still && !repaint) return;
      repaint = false;
      this.frameHandle = requestAnimationFrame(frame);
      if (!resize()) {
        lastFrame = now;
        return;
      }

      const dt = Math.min(0.033, (now - lastFrame) / 1000);
      lastFrame = now;
      elapsed += dt * 1000;

      if (!opened) {
        opened = true;
        if (!pageMode) opening();
      }

      // Not before the painting has loaded, and only while the hero is there.
      if (painting && !glimpsed && elapsed > GLIMPSE_AT) {
        glimpsed = true;
        if (window.scrollY < 80) {
          const start = Math.max(0.02, 1 - (SLOPE.from - unrolled()) / aspect);
          const end = 1 - (SLOPE.to - unrolled()) / aspect;
          const [floor, top] = sky();
          glimpse(start, skyAt(0.62), random(-0.12, -0.06), (end - start) * aspect, (top - floor) * 1.2);
        }
      }

      for (let i = pending.length - 1; i >= 0; i--) {
        if (pending[i].at <= elapsed) {
          queue.push(pending[i].splat);
          pending.splice(i, 1);
        }
      }
      while (queue.length) applySplat(queue.shift()!);

      // Vorticity confinement: a coarse grid bleeds angular momentum.
      programs.curl.use();
      gl.uniform2f(programs.curl.uniform("uTexel"), velocity.texel[0], velocity.texel[1]);
      gl.uniform1i(programs.curl.uniform("uVel"), velocity.read.attach(0));
      blit(curl);

      programs.vorticity.use();
      gl.uniform2f(programs.vorticity.uniform("uTexel"), velocity.texel[0], velocity.texel[1]);
      gl.uniform1i(programs.vorticity.uniform("uVel"), velocity.read.attach(0));
      gl.uniform1i(programs.vorticity.uniform("uCurl"), curl.attach(1));
      gl.uniform1f(programs.vorticity.uniform("uDt"), dt);
      gl.uniform1f(programs.vorticity.uniform("uEps"), 12);
      blit(velocity.write);
      velocity.swap();

      programs.divergence.use();
      gl.uniform2f(programs.divergence.uniform("uTexel"), velocity.texel[0], velocity.texel[1]);
      gl.uniform1i(programs.divergence.uniform("uVel"), velocity.read.attach(0));
      blit(divergence);

      programs.pressure.use();
      gl.uniform2f(programs.pressure.uniform("uTexel"), velocity.texel[0], velocity.texel[1]);
      gl.uniform1i(programs.pressure.uniform("uDiv"), divergence.attach(1));
      for (let i = 0; i < 22; i++) {
        gl.uniform1i(programs.pressure.uniform("uPre"), pressure.read.attach(0));
        blit(pressure.write);
        pressure.swap();
      }

      programs.gradient.use();
      gl.uniform2f(programs.gradient.uniform("uTexel"), velocity.texel[0], velocity.texel[1]);
      gl.uniform1i(programs.gradient.uniform("uPre"), pressure.read.attach(0));
      gl.uniform1i(programs.gradient.uniform("uVel"), velocity.read.attach(1));
      blit(velocity.write);
      velocity.swap();

      programs.advect.use();
      gl.uniform2f(programs.advect.uniform("uTexel"), velocity.texel[0], velocity.texel[1]);
      gl.uniform1f(programs.advect.uniform("uDt"), dt * 60);
      // Water slows down quickly, so ink settles instead of swirling forever.
      // Dissipation is per 1/60 s, so the look does not depend on frame rate.
      gl.uniform1f(programs.advect.uniform("uDiss"), Math.pow(0.985, dt * 60));
      gl.uniform1f(programs.advect.uniform("uDissB"), Math.pow(0.985, dt * 60));
      gl.uniform1i(programs.advect.uniform("uVel"), velocity.read.attach(0));
      gl.uniform1i(programs.advect.uniform("uSrc"), velocity.read.attach(0));
      blit(velocity.write);
      velocity.swap();

      // Ink fades slowly, like a wash drying into the paper.
      gl.uniform1f(programs.advect.uniform("uDiss"), Math.pow(0.997, dt * 60));
      // The brush trail closes again after a few seconds.
      gl.uniform1f(programs.advect.uniform("uDissB"), Math.pow(0.986, dt * 60));
      gl.uniform1i(programs.advect.uniform("uVel"), velocity.read.attach(0));
      gl.uniform1i(programs.advect.uniform("uSrc"), dye.read.attach(1));
      blit(dye.write);
      dye.swap();

      programs.display.use();
      gl.uniform1i(programs.display.uniform("uDye"), dye.read.attach(0));
      gl.uniform1i(programs.display.uniform("uPaper"), paper!.attach(1));
      gl.uniform2f(programs.display.uniform("uTexel"), dye.texel[0], dye.texel[1]);
      gl.uniform3f(programs.display.uniform("uInk"), ink[0], ink[1], ink[2]);
      gl.uniform3f(programs.display.uniform("uWash"), wash[0], wash[1], wash[2]);
      gl.uniform3f(programs.display.uniform("uRed"), red[0], red[1], red[2]);
      gl.uniform1f(programs.display.uniform("uDither"), 1 / 255);
      gl.uniform4f(programs.display.uniform("uText"), ...textBox());
      gl.uniform1f(programs.display.uniform("uOpacity"), opacity);
      gl.uniform1f(programs.display.uniform("uAspect"), aspect);
      gl.uniform1f(programs.display.uniform("uTime"), now / 1000);
      gl.uniform3f(programs.display.uniform("uSilk"), silk[0], silk[1], silk[2]);
      gl.uniform1f(programs.display.uniform("uPaintOpacity"), paintOpacity);
      gl.uniform1f(programs.display.uniform("uHasPainting"), painting ? 1 : 0);
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const read = scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0;
      const rightEnd = 1 - unrolled() / Math.max(1, paintingAspect - aspect);
      gl.uniform1f(programs.display.uniform("uPan"), pageMode ? rightEnd * (1 - read) : 0.5);
      // Cover the canvas with the painting, cropping whichever side is too long.
      gl.uniform2f(programs.display.uniform("uCrop"), Math.min(aspect / paintingAspect, 1), Math.min(paintingAspect / aspect, 1));
      if (band && bandEdge) {
        // All in canvas uv (y up). The column comes from the band's padding
        // box, so it matches the page grid at every width.
        const host = this.getBoundingClientRect();
        const box = band.getBoundingClientRect();
        const style = getComputedStyle(band);
        const left = box.left + parseFloat(style.paddingLeft) - host.left;
        const right = box.right - parseFloat(style.paddingRight) - host.left;
        const bottom = bandEdge.getBoundingClientRect().bottom - host.top;
        gl.uniform4f(programs.display.uniform("uKeep"), left / host.width, right / host.width, 1 - bottom / host.height, 1);
        gl.uniform2f(programs.display.uniform("uEdge"), 56 / host.width, 40 / host.height);
      } else {
        gl.uniform4f(programs.display.uniform("uKeep"), 0, 1, 0, 0);
      }
      if (painting) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, painting);
      }
      gl.uniform1i(programs.display.uniform("uPainting"), 2);
      gl.clearColor(0, 0, 0, 0);
      blit(null);
    };

    this.wake = () => {
      if (this.frameHandle || !this.isConnected) return;
      lastFrame = performance.now();
      this.frameHandle = requestAnimationFrame(frame);
    };
    this.frameHandle = requestAnimationFrame(frame);
  }

  disconnectedCallback(): void {
    cancelAnimationFrame(this.frameHandle);
    if (this.startHandle) {
      if (this.idle) cancelIdleCallback(this.startHandle);
      else clearTimeout(this.startHandle);
      this.startHandle = 0;
    }
    for (const observer of this.observers) observer.disconnect();
    for (const cleanup of this.cleanups) cleanup();
    this.observers = [];
    this.cleanups = [];
    this.booted = false;
  }
}

if (!customElements.get("fluid-ink")) {
  customElements.define("fluid-ink", FluidInk);
}
