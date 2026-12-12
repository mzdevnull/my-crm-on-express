import * as THREE from 'three';

function roundedRect(w: number, h: number, r: number) {
  const x = w / 2, y = h / 2;
  const path = new THREE.Shape();
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y);
  path.quadraticCurveTo(x, -y, x, -y + r);
  path.lineTo(x, y - r);
  path.quadraticCurveTo(x, y, x - r, y);
  path.lineTo(-x + r, y);
  path.quadraticCurveTo(-x, y, -x, y - r);
  path.lineTo(-x, -y + r);
  path.quadraticCurveTo(-x, -y, -x + r, -y);
  return path;
}

function disc(radius: number) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  return shape;
}

function createProject() {
  const project = new THREE.Group();
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  function plate(parent: THREE.Group, shape: THREE.Shape, color: number, depth: number,
    x: number, y: number, z: number, bevel = 0.02) {
    let material = materials.get(color);
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color, roughness: 0.46 });
      materials.set(color, material);
    }
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 16,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  const violet = 0x6844af, lilac = 0xd1b7f3, ink = 0x8870b0;
  const paper = 0xfffcff;
  // One continuous outline keeps the tab readable as the folder turns.
  const back = new THREE.Shape();
  back.moveTo(-1.09, -1.32);
  back.lineTo(1.09, -1.32);
  back.quadraticCurveTo(1.23, -1.32, 1.23, -1.18);
  back.lineTo(1.23, 0.14);
  back.quadraticCurveTo(1.23, 0.28, 1.09, 0.28);
  back.lineTo(-0.15, 0.28);
  back.bezierCurveTo(-0.31, 0.28, -0.34, 0.58, -0.52, 0.58);
  back.lineTo(-1.09, 0.58);
  back.quadraticCurveTo(-1.23, 0.58, -1.23, 0.44);
  back.lineTo(-1.23, -1.18);
  back.quadraticCurveTo(-1.23, -1.32, -1.09, -1.32);
  plate(project, back, 0x9675c7, 0.13, 0, 0, -0.35);
  plate(project, roundedRect(2.45, 0.54, 0.12), violet, 0.10, 0, -1.26, 0.01).rotation.x = Math.PI / 2;
  const cover = new THREE.Group();
  cover.position.set(0, -0.69, 0.32);
  cover.rotation.x = 0.29;
  project.add(cover);
  plate(cover, roundedRect(2.50, 1.30, 0.14), lilac, 0.12, 0, 0, 0, 0.045);
  // A small raised label on the front cover.
  plate(cover, roundedRect(0.65, 0.24, 0.05), 0xeadffb, 0.02, -0.70, 0.26, 0.16);
  plate(cover, roundedRect(0.39, 0.035, 0.015), ink, 0.012, -0.70, 0.26, 0.19, 0.005);

  function portrait(group: THREE.Group, x: number, y: number, z: number, scale: number, color: number) {
    const bust = new THREE.Group();
    group.add(bust);
    bust.position.set(x, y, z);
    bust.scale.setScalar(scale);
    plate(bust, disc(0.14), color, 0.018, 0, 0.13, 0);
    const shoulders = new THREE.Shape();
    shoulders.moveTo(-0.25, -0.18);
    shoulders.bezierCurveTo(-0.22, 0.08, 0.22, 0.08, 0.25, -0.18);
    shoulders.quadraticCurveTo(0, -0.29, -0.25, -0.18);
    plate(bust, shoulders, color, 0.018, 0, 0, 0);
  }

  const contact = new THREE.Group();
  plate(contact, roundedRect(1.13, 0.65, 0.09), paper, 0.07, 0, 0, 0);
  portrait(contact, -0.29, 0.03, 0.105, 0.79, violet);
  for (const [y, w] of [[0.10, 0.37], [-0.04, 0.26]]) {
    plate(contact, roundedRect(w, 0.05, 0.02), ink, 0.01, 0.03 + w / 2, y, 0.10, 0.006);
  }

  const avatar = new THREE.Group();
  plate(avatar, disc(0.38), violet, 0.07, 0, 0, 0);
  plate(avatar, disc(0.32), 0xad8ad9, 0.025, 0, 0, 0.09);
  portrait(avatar, 0, 0, 0.14, 0.95, paper);

  const task = new THREE.Group();
  plate(task, roundedRect(0.77, 0.98, 0.085), paper, 0.07, 0, 0, 0);
  const box = roundedRect(0.32, 0.32, 0.055);
  const hole = roundedRect(0.25, 0.25, 0.035);
  box.holes.push(hole);
  plate(task, box, ink, 0.012, 0, 0.17, 0.105, 0.004);
  for (const y of [-0.14, -0.27]) {
    plate(task, roundedRect(y === -0.14 ? 0.46 : 0.31, 0.045, 0.02), lilac, 0.01, 0, y, 0.10, 0.006);
  }
  const tickShape = new THREE.Shape([
    [-0.14, 0], [-0.092, 0.042], [-0.025, -0.025], [0.14, 0.15], [0.19, 0.10], [-0.025, -0.12],
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  const tick = plate(task, tickShape, 0x16844d, 0.022, 0, 0.17, 0.14, 0.007);

  project.add(contact, avatar, task);
  const flights = [
    { item: contact, from: new THREE.Vector3(-1.48, 0.94, 0.35), to: new THREE.Vector3(-0.71, 0.12, -0.10), tilt: 0.16 },
    { item: avatar, from: new THREE.Vector3(0.18, 1.58, -0.50), to: new THREE.Vector3(0.06, 0.24, -0.06), tilt: -0.12 },
    { item: task, from: new THREE.Vector3(1.55, 0.71, 0.54), to: new THREE.Vector3(0.75, 0.14, 0.08), tilt: -0.17 },
  ];
  const smooth = THREE.MathUtils.smoothstep;
  function animate(seconds: number) {
    const time = seconds % 11;
    const phase = time * Math.PI * 2 / 11;
    project.rotation.set(0.19 + 0.055 * Math.cos(phase), -0.49 + 0.19 * Math.sin(phase), 0.035 * Math.sin(phase));
    project.position.y = 0.055 * Math.sin(phase);
    flights.forEach(({ item, from, to, tilt }, i) => {
      const arrival = 0.85 + i * 1.48;
      const progress = smooth(time, arrival, arrival + 1.65) * (1 - smooth(time, 7.50 + i * 0.23, 9.65 + i * 0.23));
      const arc = Math.sin(progress * Math.PI);
      item.position.lerpVectors(from, to, progress);
      item.position.y += 0.36 * arc + 0.05 * (1 - progress) * Math.sin(phase + i);
      item.position.x += 0.10 * (1 - progress) * Math.sin(phase + i);
      item.position.z += 0.28 * arc + 0.16 * (1 - progress) * Math.cos(phase + i);
      item.rotation.set(-0.06 * arc, (1 - progress) * tilt * 1.7 + 0.28 * progress, tilt * (1 - 0.65 * progress));
    });
    const checked = smooth(time, 5.46, 5.85) * (1 - smooth(time, 7.96, 8.40));
    tick.visible = checked > 0;
    tick.scale.setScalar(checked);
  }

  function dispose() {
    project.traverse(object => {
      if (object instanceof THREE.Mesh) object.geometry.dispose();
    });
    materials.forEach(material => material.dispose());
  }
  return { project, animate, dispose };
}

export function mountProject(host: HTMLElement) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    // Authentication remains available on devices without WebGL.
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 20);
  camera.position.z = 8;
  const { project, animate, dispose } = createProject();
  scene.add(project, new THREE.HemisphereLight(0xfff6ff, 0x8074ae, 1.6));
  const key = new THREE.DirectionalLight(0xfff7ff, 2.2);
  key.position.set(-3, 4, 5);
  const rim = new THREE.DirectionalLight(0xcbc4ff, 1.8);
  rim.position.set(3, 2, -3);
  scene.add(key, rim);

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const start = performance.now();
  function draw() {
    animate(motion.matches ? 6.7 : (performance.now() - start) / 1000);
    renderer.render(scene, camera);
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const halfHeight = Math.max(2.24, 2.25 / aspect);
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.right = halfHeight * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    draw();
  }
  function updateMotion() {
    renderer.setAnimationLoop(motion.matches ? null : draw);
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  updateMotion();
  motion.addEventListener('change', updateMotion);
  return () => {
    motion.removeEventListener('change', updateMotion);
    observer.disconnect();
    renderer.setAnimationLoop(null);
    dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
