import * as THREE from "three";
import bands from "./assets/saturn-bands.png";

// Radii in equatorial planet units. One continuous density profile drives
// both ring transmission and the fine stripes of shadow on the atmosphere.
function ringTexture() {
  const size = 4096;
  const pixels = new Uint8Array(size);
  const ramp = (a: number, b: number, r: number) => THREE.MathUtils.smoothstep(r, a, b);
  let seed = 26135;
  for (let i = 0; i < size; i++) {
    const r = 1.12 + i / size * 1.26;
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    const dust = seed / 2147483648;
    const base = r < 1.24 ? .04 : r < 1.52 ? .24 : r < 1.94 ? .85
      : r < 2.013 ? .07 : r < 2.27 ? .61 : r < 2.285 ? .08 : r < 2.33 ? .48 : .035;
    const waves = .93 + .14 * Math.sin(85*r + 3*Math.sin(17*r)) + .07 * Math.sin(211*r)
      + .16 * Math.cos(481*r + 7*Math.sin(r*32)) + .13 * Math.cos(1410*r) + .29*dust;
    const gaps = 1 - .75 * Math.pow(Math.max(0, Math.sin(r*92+4*Math.cos(23*r))), 45);
    pixels[i] = 255 * Math.min(1, base*waves*gaps) * ramp(1.12,1.3,r) * (1-ramp(2.33,2.38,r));
  }
  const map = new THREE.DataTexture(pixels, size, 1, THREE.RedFormat);
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

const common = `
  uniform vec3 sunlight;
  uniform vec3 eye;
  uniform sampler2D density;
  uniform float seconds;
  varying vec3 p;
  float opacityAt(float r) {
    return texture2D(density, vec2((r - 1.12)/1.26, 0.5)).r;
  }
`;

const surface = common + `
  uniform sampler2D clouds;
  varying vec2 coord;
  void main() {
    vec3 n = normalize(p * vec3(1., 1.2, 1.));
    float latitude = coord.y;
    float wind = sin(latitude*49.) * 0.000075;
    float layer = texture2D(clouds, coord + vec2(seconds*wind, 0.), -.82).r;
    float upper = texture2D(clouds, vec2(coord.x*2. - seconds*0.0008, latitude)).r;
    // Shade small height changes along the moving cloud bands.
    vec2 uvWind = coord + vec2(seconds*wind, 0.);
    vec2 stepUV = vec2(.0015, .001);
    float east = texture2D(clouds, uvWind + vec2(stepUV.x,0.), -.82).r;
    float north = texture2D(clouds, uvWind + vec2(0.,stepUV.y), -.82).r;
    vec3 tangent = normalize(vec3(n.z,0.,-n.x) + vec3(.00001,0.,0.));
    vec3 relief = tangent*(layer-east) + cross(n,tangent)*(layer-north);
    vec3 cloudNormal = normalize(n + relief*.48);
    float albedo = clamp((mix(layer, upper, .16)-.55)*1.32+.55, .08, .96);
    float mu = dot(cloudNormal, sunlight);
    float facing = max(0., dot(n,eye));
    float direct = pow(max(0.,mu+.09)/1.09,.62) * smoothstep(-.09,.14,mu);
    float rim = 1.-min(1.,facing);
    float silver = (pow(rim, 5.)*.26 + pow(rim, 18.)*.32)
      * (.18+.82*smoothstep(-.48,.65,mu));
    float t = -p.y/sunlight.y;
    float radius = length((p+sunlight*t).xz);
    float penumbra = max(.001, t*.005);
    float shade = (opacityAt(radius-penumbra)+2.*opacityAt(radius)+opacityAt(radius+penumbra))*.25;
    float shadow = 1. - step(0.,t)*shade*.86;
    float bounce = .012+.055*max(0.,-n.y)+.034*exp(-abs(p.y)*7.);
    float light = albedo*(bounce+1.18*direct*shadow) + silver;
    gl_FragColor = vec4(vec3(min(light,.78)+.2*(1.-exp(-5.*max(light-.78,0.)))),1.);
  }`;

const ring = common + `
  void main() {
    float r = length(p.xz);
    float d = texture2D(density,vec2((r-1.12)/1.26,.5),-.85).r;
    d *= .90 + .10*sin(96.*r+2.*sin(18.*r)) + .045*cos(164.*r);
    // Intersect a sun ray with the oblate globe in its local frame.
    vec3 origin = p*vec3(1.,1.096,1.);
    vec3 sun = normalize(sunlight*vec3(1.,1.096,1.));
    float along = min(0.,dot(origin,sun));
    float miss = length(origin-sun*along);
    float shade = smoothstep(.975,1.025,miss);
    float phase = atan(p.z,p.x)+seconds*.155/pow(r,1.5);
    float grains = sin(phase*68.+r*194.) * cos(phase*17.-r*72.);
    d *= 1.+.085*grains+.05*sin(phase*12.+r*72.);
    float value = (.42 + .48*d + .016*grains) * mix(.065,1.,shade);
    gl_FragColor = vec4(vec3(value),1.-exp(-d*2.45));
  }`;

export function mountSaturn(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new THREE.WebGLRenderer({canvas, context, alpha:true});
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2.44,2.44,1.085,-1.085,.1,20);
  camera.position.z = 7;
  const system = new THREE.Group();
  scene.add(system);
  const density = ringTexture();
  const cloudMap = new THREE.TextureLoader().load(bands, () => {
    if (disposed) return;
    redraw();
    canvas.dataset.ready = "true";
  });
  cloudMap.wrapS = THREE.RepeatWrapping;
  cloudMap.anisotropy = context.getContextAttributes()?.antialias ? Math.min(4,renderer.capabilities.getMaxAnisotropy()) : 1;
  const uniforms = {
    clouds: { value: cloudMap }, density: { value: density },
    seconds: { value: 0 }, sunlight: { value: new THREE.Vector3() }, eye: { value: new THREE.Vector3() },
  };
  const planet = new THREE.Mesh(new THREE.SphereGeometry(1,128,80), new THREE.ShaderMaterial({
    uniforms, fragmentShader: surface,
    vertexShader: `varying vec3 p; varying vec2 coord;
      uniform float seconds;
      void main(){
        coord=uv;
        float a=seconds*.057;
        p=vec3(position.x*cos(a)+position.z*sin(a),position.y*.912,position.z*cos(a)-position.x*sin(a));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
  }));
  const disc = new THREE.Mesh(new THREE.RingGeometry(1.12,2.38,384).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    uniforms, fragmentShader:ring, side:THREE.DoubleSide, transparent:true, depthWrite:false, forceSinglePass:true,
    vertexShader:`varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  }));
  system.add(planet,disc);

  // Instanced by the point primitive. Individual orbit speeds vary with radius.
  const orbitData = new Float32Array(3600*3);
  for (let i=0;i<orbitData.length;i+=3) {
    orbitData[i] = Math.random() < .72 ? 1.52+Math.random()*.42 : 2.02+Math.random()*.24;
    orbitData[i+1] = Math.random()*Math.PI*2;
    orbitData[i+2] = Math.random();
  }
  const grains = new THREE.BufferGeometry();
  grains.setAttribute("position",new THREE.BufferAttribute(orbitData,3));
  const grainScale = {value:1};
  const particles = new THREE.Points(grains,new THREE.ShaderMaterial({
    uniforms:{...uniforms,grainScale},transparent:true,depthWrite:false,
    vertexShader:`uniform float seconds, grainScale; uniform vec3 sunlight; varying float intensity;
      void main(){
        float r=position.x, a=position.y-seconds*.155/pow(r,1.5);
        vec3 pos=vec3(r*cos(a),.012*(position.z-.5),r*sin(a));
        vec3 sun=normalize(sunlight*vec3(1.,1.096,1.));
        float shade=smoothstep(.97,1.03,length(pos-sun*min(0.,dot(pos,sun))));
        intensity=shade*(.09+.69*pow(position.z,9.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
        gl_PointSize=grainScale*(1.1+position.z*1.1);
      }`,
    fragmentShader:`varying float intensity;
      void main(){
        float coverage=1.-smoothstep(.06,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(vec3(1.),intensity*coverage);
      }`,
  }));
  particles.frustumCulled=false;
  particles.renderOrder=2;
  system.add(particles);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const target = new THREE.Vector2(), cursor = new THREE.Vector2();
  const inverse = new THREE.Quaternion();
  let disposed=false, visible=false, frame=0, previous=0, seconds=0;
  const compact = document.querySelector(".starfield[data-compact]");
  let quality = compact ? 0 : navigator.hardwareConcurrency <= 4 ? 1 : 2;
  let slowFrames=0;
  function resize() {
    const ratio = Math.min(devicePixelRatio*1.35,[.72,1.25,1.8][quality]);
    const width = Math.min(2048, Math.max(2,Math.round(canvas.clientWidth*ratio)));
    renderer.setSize(width,Math.round(width*4/9),false);
    grainScale.value=Math.max(1,width/650);
    grains.setDrawRange(0,[480,1400,3600][quality]);

    redraw();
  }
  function redraw() {
    if (!visible || disposed || document.hidden) return;
    const sway = motion.matches ? 0 : Math.sin(seconds*.245);
    system.rotation.set(.282+.028*sway+.045*cursor.y, .075*cursor.x, .014*sway-.02*cursor.x);
    system.position.set(cursor.x*.048, cursor.y*.032 + sway*.033, 0);
    inverse.copy(system.quaternion).invert();
    uniforms.sunlight.value.set(-.83,.56,-.11).normalize().applyQuaternion(inverse);
    uniforms.eye.value.set(0,0,1).applyQuaternion(inverse);
    uniforms.seconds.value=seconds;
    renderer.render(scene,camera);
  }
  function tick(now:number) {
    const delta=now-previous;
    if (delta >= [48,32,24][quality]) {
      previous=now;
      const dt=Math.min(.25,delta/1000);
      seconds+=dt;
      cursor.lerp(target,1-Math.exp(-dt*3.4));
      slowFrames = delta>62 ? slowFrames+1 : Math.max(0,slowFrames-1);
      if (quality>0 && slowFrames>=9) {
        quality--;
        slowFrames=0;
        resize();
      } else redraw();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || disposed) return;
    if (motion.matches) cursor.set(0,0);
    previous=performance.now();
    redraw();
    if (!motion.matches) frame=requestAnimationFrame(tick);
  }
  function follow(e:PointerEvent) {
    if (!motion.matches && e.pointerType==="mouse") target.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
  }
  function reset() {target.set(0,0);}
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
  const bounds=new ResizeObserver(resize);
  bounds.observe(canvas);
  observer.observe(canvas);
  motion.addEventListener("change",sync);
  document.addEventListener("visibilitychange",sync);
  window.addEventListener("pointermove",follow);
  document.documentElement.addEventListener("pointerleave",reset);
  window.addEventListener("blur",reset);
  return () => {
    disposed=true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    bounds.disconnect();
    motion.removeEventListener("change",sync);
    document.removeEventListener("visibilitychange",sync);
    window.removeEventListener("pointermove",follow);
    document.documentElement.removeEventListener("pointerleave",reset);
    window.removeEventListener("blur",reset);
    for(const obj of [planet,disc,particles]) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
    density.dispose();
    cloudMap.dispose();
    renderer.dispose();
    delete canvas.dataset.ready;
  };
}
