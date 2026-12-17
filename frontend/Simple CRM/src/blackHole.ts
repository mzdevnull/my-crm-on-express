import * as THREE from "three";

// The lens and the disk share a screen plane in units of half the canvas height.
const frame = `
  uniform float seconds, tilt, roll;
  uniform vec2 center;
  mat2 rotateBy(float a) {
    return mat2(cos(a),sin(a),-sin(a),cos(a));
  }
`;

const lens = frame + `
  uniform sampler2D farStars, nearStars;
  uniform vec4 farRect, nearRect;
  varying vec2 vUv;
  void main(){
    vec2 scale = vec2(4.5,2.);
    vec2 p = (vUv-.5)*scale-center;
    float r = length(p);
    if (r<.452) {gl_FragColor=vec4(0.,0.,0.,1.);return;}
    float mask = 1.-smoothstep(.72,1.42,r);
    mask *= 1.-smoothstep(.82,.995,abs(2.*vUv.y-1.));
    if(mask<=0.) discard;
    // Thin-lens deflection, fading to the undistorted global sky at the edge.
    vec2 source = vUv - p/scale*(.418*mask/(r*r));
    float stars = texture2D(farStars,farRect.xy+farRect.zw*source).a
                + texture2D(nearStars,nearRect.xy+nearRect.zw*source).a;
    float d = abs(r-.475);
    float rim = .89*exp(-137.*d) + .21*exp(-28.*d) + .095*exp(-7.*d);
    vec2 axis=rotateBy(-roll)*p;
    float halo=.29*exp(-abs(axis.y+tilt*r)*8.-abs(axis.x)*1.24);
    halo+=.13*exp(-abs(r-.57)*12.);
    float light = halo + stars*smoothstep(.48,.62,r) + rim*(.98-.25*p.x)*(1.+.045*sin(seconds*.74));
    gl_FragColor=vec4(vec3(light*smoothstep(.452,.474,r)),mask);
  }
`;

// Map orbital coordinates to the direct image and two bent images of the far
// side. Smooth the tangent near the photon orbit to keep the stream continuous.
const projection = frame + `
  vec2 projectDisk(float radius,float angle,float height,float branch) {
    float x=radius*cos(angle);
    float z=radius*sin(angle);
    float y=tilt*z;
    if(branch!=0.) {
      float b=.248-x*x;
      float bend=.5*(b+sqrt(b*b+.014))*smoothstep(0.,.42,z);
      float slope=branch>0. ? tilt*.86+.22*exp(-1.65*x*x) : .045+tilt*.64;
      y=branch*sqrt(bend+slope*slope*z*z);
    }
    return center+rotateBy(roll)*vec2(x,y+height);
  }
  vec4 screen(vec2 p){return vec4(p/vec2(2.25,1.),0.,1.);}
`;

const flowVertex = projection + `
  attribute float branch;
  varying vec3 orbit;
  void main(){
    orbit=vec3(position.xy,branch);
    gl_Position=screen(projectDisk(position.x,position.y,0.,branch));
  }
`;

const flowFragment = `
  uniform sampler2D turbulence;
  uniform float seconds;
  varying vec3 orbit;
  void main(){
    float r=orbit.x, a=orbit.y, branch=orbit.z;
    // Two shearing streams with different orbital velocities. Wrapping the
    // angular coordinate keeps the texture seamless across the near ansa.
    float speed=inversesqrt(r*r*r);
    // Bounded shear keeps the filaments sharp after long sessions.
    float u=a*.159155-seconds*.043+.084*speed*sin(.32*seconds+r);
    float v=r+.018*sin(4.*a-seconds*.58+r*8.)+.009*cos(7.*a+15.*r-seconds*.82);
    float eddy=texture2D(turbulence,vec2(u,v*.11),-.45).r-.5;
    float filaments=texture2D(turbulence,vec2(u,v*.52+eddy*.018),-.9).r;
    float grain=texture2D(turbulence,vec2(u*4.+.018*seconds,v*1.17+eddy*.042),-.55).r;
    float ribbon=.5+.5*cos(134.*v+eddy*5.+sin(36.*v-a*3.));
    float density=pow(max(.02,filaments*1.06+grain*.43+eddy*.73),2.9)*(.64+.63*ribbon);
    float hot=exp(-3.1*abs(r-.82));
    float edge=smoothstep(.56,.84,r)*(1.-smoothstep(1.23,2.18,r));
    float beam=.94-.29*cos(a);
    float power=branch==0. ? 1.28 : branch>0. ? .98 : .49;
    float radiance=power*beam*edge*(.23+hot)*(.34+density*1.46);
    radiance*=1.+.055*sin(seconds*.9+2.*a);
    // Reduce overlap where the two images meet at grazing angles.
    float exposure=branch==0. ? 1. : .64+.36*smoothstep(.0,.48,sin(a));
    gl_FragColor=vec4(vec3(1.),exposure*(1.-exp(-radiance)));
  }
`;

const particleVertex = projection + `
  uniform float pixelScale;
  varying float intensity;
  void main(){
    float life=fract(position.x+seconds*(.016+.011*position.z));
    float r=2.15-life*1.61;
    float a=position.y+12.*(2.15-r)/sqrt(r);
    float h=(position.z-.5)*(.074+.088*r)*sin(a*3.+position.y);
    float branch=sin(a)>0. ? 1. : 0.;
    vec2 pos=projectDisk(r,a,h,branch);
    intensity=(.11+.53*pow(position.z,5.))*smoothstep(0.,.24,life)*(1.-smoothstep(.78,1.,life));
    gl_Position=screen(pos);
    gl_PointSize=pixelScale*(1.1+1.6*position.z);
  }
`;

function makeNoise() {
  const width=32, height=256;
  const pixels=new Uint8Array(width*height);
  let seed=73;
  for(let i=0;i<pixels.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    pixels[i]=seed>>>24;
  }
  const map=new THREE.DataTexture(pixels,width,height,THREE.RedFormat);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

function diskGeometry() {
  const positions:number[]=[], branches:number[]=[], indices:number[]=[];
  const segments=112, bands=32;
  for(const branch of [1,-1,0]){
    for(let i=0;i<=bands;i++){
      for(let j=0;j<=segments;j++){
        const k=branches.length;
        positions.push(.56+1.62*i/bands, (branch===0?-1:1)*Math.PI*j/segments,0);
        branches.push(branch);
        if(i && j) indices.push(k-segments-2,k-1,k,k-segments-2,k,k-segments-1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute("branch",new THREE.Float32BufferAttribute(branches,1));
  geometry.setIndex(indices);
  return geometry;
}

export function mountBlackHole(canvas:HTMLCanvasElement,context:WebGL2RenderingContext) {
  const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true});
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
  const layers=Array.from(document.querySelectorAll<HTMLCanvasElement>(".starfield canvas"));
  const sky=layers.map(layer=>{
    const texture=new THREE.CanvasTexture(layer);
    texture.generateMipmaps=false;
    texture.minFilter=THREE.LinearFilter;
    return texture;
  });
  const noise=makeNoise();
  const uniforms={
    seconds:{value:0}, center:{value:new THREE.Vector2()}, tilt:{value:.115}, roll:{value:.14},
    turbulence:{value:noise}, pixelScale:{value:1},
    farStars:{value:sky[0]}, nearStars:{value:sky[1]},
    farRect:{value:new THREE.Vector4()}, nearRect:{value:new THREE.Vector4()},
  };
  const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,fragmentShader:lens,
    vertexShader:`varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}`,
  }));
  const disc=new THREE.Mesh(diskGeometry(),new THREE.ShaderMaterial({
    uniforms,vertexShader:flowVertex,fragmentShader:flowFragment,side:THREE.DoubleSide,
    forceSinglePass:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  }));
  const grains=new THREE.BufferGeometry();
  const seeds=new Float32Array(7200*3);
  for(let i=0;i<seeds.length;i+=3){
    seeds[i]=Math.random();
    seeds[i+1]=Math.random()*Math.PI*2;
    seeds[i+2]=Math.random();
  }
  grains.setAttribute("position",new THREE.BufferAttribute(seeds,3));
  const particles=new THREE.Points(grains,new THREE.ShaderMaterial({
    uniforms,vertexShader:particleVertex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    fragmentShader:`varying float intensity;
      void main(){
        float light=intensity*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5)));
        gl_FragColor=vec4(vec3(1.),light);
      }`,
  }));
  disc.renderOrder=1;
  particles.renderOrder=2;
  scene.add(backdrop,disc,particles);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const target = new THREE.Vector2(), cursor = new THREE.Vector2();

  let disposed=false, visible=false, frame=0, previous=0, seconds=0;
  const compact = document.querySelector(".starfield[data-compact]");
  let quality = compact ? 0 : navigator.hardwareConcurrency <= 4 ? 1 : 2;
  let slowFrames=0;
  function resize() {
    const cap = quality===0 && canvas.clientWidth<400 ? 1.2 : [.72,1.25,1.8][quality];
    const ratio = Math.min(devicePixelRatio*1.35,cap);
    const width = Math.min(2048, Math.max(2,Math.round(canvas.clientWidth*ratio)));
    renderer.setSize(width,Math.max(1,Math.round(width*4/9)),false);
    uniforms.pixelScale.value=Math.max(1,width/650);
    grains.setDrawRange(0,[2100,4200,7200][quality]);

    redraw();
  }
  function redraw() {
    if (!visible || disposed || document.hidden) return;
    const sway = motion.matches ? 0 : Math.sin(seconds*.245);
    uniforms.center.value.set(cursor.x*.06,sway*.026+cursor.y*.04);
    uniforms.tilt.value=.12+.018*sway+.038*cursor.y;
    uniforms.roll.value=.155+.028*sway+.045*cursor.x;
    const rect=canvas.getBoundingClientRect();
    layers.forEach((layer,i)=>{
      const bounds=layer.getBoundingClientRect();
      const uv=i ? uniforms.nearRect.value : uniforms.farRect.value;
      uv.set((rect.left-bounds.left)/bounds.width,(bounds.bottom-rect.bottom)/bounds.height,
        rect.width/bounds.width,rect.height/bounds.height);
    });
    uniforms.seconds.value=seconds;
    renderer.render(scene,camera);
    if (!canvas.dataset.ready) canvas.dataset.ready="true";
  }
  // Do not queue more animated frames while the GPU is still busy.
  let pending: WebGLSync | null=null;
  function tick(now:number) {
    const delta=now-previous;
    if (delta >= [48,32,24][quality]) {
      if (pending) {
        const status=context.clientWaitSync(pending,0,0);
        if (status===context.TIMEOUT_EXPIRED) {
          frame=requestAnimationFrame(tick);
          return;
        }
        context.deleteSync(pending);
        pending=null;
      }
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
      pending=context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE,0);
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
  // Starfield only repaints when dimensions or quality change.
  const updates=new MutationObserver(()=>{
    sky.forEach(texture=>{texture.needsUpdate=true;});
    redraw();
  });
  layers.forEach(layer=>updates.observe(layer,{attributes:true,attributeFilter:["width","height"]}));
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
    for(const obj of [backdrop,disc,particles]) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
    noise.dispose();
    sky.forEach(texture=>texture.dispose());
    updates.disconnect();
    if (pending) context.deleteSync(pending);
    renderer.dispose();
    delete canvas.dataset.ready;
  };
}
