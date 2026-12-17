import * as THREE from 'three';

export function roundedRect(w: number, h: number, r: number) {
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

export function disc(radius: number) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  return shape;
}

export function sculpt() {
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

  function dispose() {
    project.traverse(object => {
      if (object instanceof THREE.Mesh) object.geometry.dispose();
    });
    materials.forEach(material => material.dispose());
  }
  return { project, plate, dispose };
}

interface Sculpture {
  project: THREE.Group;
  animate: (seconds: number) => void;
  dispose: () => void;
}

export function mountSculpture(host: HTMLElement, create: () => Sculpture,
  widthRadius: number, heightRadius: number, stillTime: number) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    // Authentication remains available on devices without WebGL.
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, navigator.hardwareConcurrency <= 4 ? 1 : 1.5));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 20);
  camera.position.z = 8;
  const { project, animate, dispose } = create();
  scene.add(project, new THREE.HemisphereLight(0xfff6ff, 0x8074ae, 1.6));
  const key = new THREE.DirectionalLight(0xfff7ff, 2.2);
  key.position.set(-3, 4, 5);
  const rim = new THREE.DirectionalLight(0xcbc4ff, 1.8);
  rim.position.set(3, 2, -3);
  scene.add(key, rim);

  // Satellites share a single geometry and orbit independently of the CRM sculpture.
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const satellites = [0x76ecff, 0xf486d9, 0x9181ff].map((color, i) => {
    const moon = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({
      color, metalness: 0.32, roughness: 0.22, emissive: color, emissiveIntensity: 0.12,
    }));
    moon.scale.setScalar(0.055 + i * 0.035);
    scene.add(moon);
    return moon;
  });

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const start = performance.now();
  function draw() {
    const seconds = motion.matches ? stillTime : (performance.now() - start) / 1000;
    animate(seconds);
    satellites.forEach((moon, index) => {
      const phase = seconds * 0.16 + index * 2.094;
      moon.position.set(Math.cos(phase) * widthRadius * 0.9,
        Math.sin(phase + 0.5) * heightRadius * 0.72, Math.sin(phase) * 1.4);
    });
    renderer.render(scene, camera);
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const halfHeight = Math.max(heightRadius, widthRadius / aspect);
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.right = halfHeight * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    draw();
  }
  let visible = true, last = 0;
  const interval = 1000 / (navigator.hardwareConcurrency <= 4 ? 20 : 36);
  function frame() {
    const now = performance.now();
    if (now - last >= interval) { last = now; draw(); }
  }
  function updateMotion() {
    renderer.setAnimationLoop(motion.matches || !visible ? null : frame);
    draw();
  }
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; updateMotion(); });
  visibility.observe(host);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  updateMotion();
  motion.addEventListener('change', updateMotion);
  return () => {
    motion.removeEventListener('change', updateMotion);
    observer.disconnect();
    visibility.disconnect();
    renderer.setAnimationLoop(null);
    dispose();
    sphere.dispose();
    satellites.forEach(moon => moon.material.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  };
}
