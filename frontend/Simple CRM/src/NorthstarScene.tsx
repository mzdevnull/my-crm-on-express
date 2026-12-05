import { useEffect, useRef } from 'react';
import type * as ThreeTypes from 'three';

const accent = 0x5367e8;

function NorthstarScene() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let cleanupScene = () => {};
    void import('three').then((THREE) => {
      if (disposed) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0, 7.4);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0x9ca8d8, 1.8));
    const keyLight = new THREE.PointLight(0xffffff, 42, 18);
    keyLight.position.set(3.2, 3.5, 5);
    scene.add(keyLight);
    const accentLight = new THREE.PointLight(accent, 28, 14);
    accentLight.position.set(-3.5, -1.5, 3);
    scene.add(accentLight);

    const system = new THREE.Group();
    scene.add(system);

    const coreMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x424858,
      metalness: 0.88,
      roughness: 0.26,
      clearcoat: 0.8,
      clearcoatRoughness: 0.2,
      flatShading: true,
    });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.13, 1), coreMaterial);
    system.add(core);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(core.geometry),
      new THREE.LineBasicMaterial({ color: 0xaab5e8, transparent: true, opacity: 0.34 }),
    );
    core.add(edges);

    const orbitGroups: ThreeTypes.Group[] = [];
    const pulseNodes: ThreeTypes.Mesh[] = [];
    const orbitSpecs = [
      { radius: 1.82, tube: 0.007, tilt: [0.72, 0.2, 0.35] as [number, number, number], speed: 0.16 },
      { radius: 2.12, tube: 0.005, tilt: [-0.5, 0.74, -0.22] as [number, number, number], speed: -0.11 },
      { radius: 1.98, tube: 0.004, tilt: [0.18, -0.58, 0.9] as [number, number, number], speed: 0.08 },
    ];

    orbitSpecs.forEach((spec, orbitIndex) => {
      const orbit = new THREE.Group();
      orbit.rotation.set(...spec.tilt);
      system.add(orbit);
      orbitGroups.push(orbit);

      const orbitMaterial = new THREE.MeshBasicMaterial({
        color: orbitIndex === 1 ? 0x8791b2 : accent,
        transparent: true,
        opacity: orbitIndex === 1 ? 0.24 : 0.34,
      });
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(spec.radius, spec.tube, 6, 112),
        orbitMaterial,
      );
      orbit.add(ring);

      const nodeCount = 4;
      const nodePoints: ThreeTypes.Vector3[] = [];
      for (let i = 0; i < nodeCount; i += 1) {
        const angle = (i / nodeCount) * Math.PI * 2 + orbitIndex * 0.45;
        const point = new THREE.Vector3(Math.cos(angle) * spec.radius, Math.sin(angle) * spec.radius, 0);
        nodePoints.push(point);

        const nodeMaterial = new THREE.MeshBasicMaterial({ color: i === 0 ? 0xc3caff : accent });
        const node = new THREE.Mesh(new THREE.SphereGeometry(i === 0 ? 0.055 : 0.037, 12, 12), nodeMaterial);
        node.position.copy(point);
        orbit.add(node);
        pulseNodes.push(node);
      }

      const linkPoints = nodePoints.flatMap((point, index) => [point, nodePoints[(index + 1) % nodeCount]]);
      const links = new THREE.BufferGeometry().setFromPoints(linkPoints);
      orbit.add(new THREE.LineSegments(
        links,
        new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.2 }),
      ));
    });

    const pointer = { x: 0, y: 0 };
    const targetPointer = { x: 0, y: 0 };
    const onPointerMove = (event: PointerEvent) => {
      const bounds = host.getBoundingClientRect();
      targetPointer.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.34;
      targetPointer.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.24;
    };
    const onPointerLeave = () => {
      targetPointer.x = 0;
      targetPointer.y = 0;
    };
    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave);

    const resizeObserver = new ResizeObserver(() => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    resizeObserver.observe(host);

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frameId = 0;
    let elapsed = 0;
    let previousTime = 0;
    const renderFrame = (time: number) => {
      if (!reduceMotion) frameId = requestAnimationFrame(renderFrame);
      const delta = Math.min((time - previousTime) / 1000, 0.05);
      previousTime = time;
      if (!reduceMotion) elapsed += delta;

      pointer.x += (targetPointer.x - pointer.x) * 0.035;
      pointer.y += (targetPointer.y - pointer.y) * 0.035;
      system.rotation.y = elapsed * 0.12 + pointer.x;
      system.rotation.x = pointer.y + Math.sin(elapsed * 0.16) * 0.035;
      core.rotation.y = elapsed * 0.19;
      core.rotation.x = elapsed * 0.11;
      orbitGroups.forEach((orbit, index) => {
        if (!reduceMotion) orbit.rotation.z += delta * orbitSpecs[index].speed;
      });
      pulseNodes.forEach((node, index) => {
        const pulse = reduceMotion ? 1 : 1 + Math.sin(elapsed * 1.7 + index * 1.3) * 0.17;
        node.scale.setScalar(pulse);
      });
      renderer.render(scene, camera);
    };
    frameId = requestAnimationFrame(renderFrame);

    cleanupScene = () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
    }).catch(() => {
      if (!disposed) host.dataset.sceneUnavailable = 'true';
    });

    return () => {
      disposed = true;
      cleanupScene();
    };
  }, []);

  return <div ref={hostRef} className="northstar-scene" aria-hidden="true" />;
}

export default NorthstarScene;
