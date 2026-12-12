import * as THREE from 'three';
import { disc, mountSculpture, roundedRect, sculpt } from './sculpture';

function createRoute() {
  const { project, plate, dispose } = sculpt();
  const purple = 0x6844af, lilac = 0xd1b7f3, paper = 0xfffcff;
  const client = new THREE.Group(), folder = new THREE.Group(), task = new THREE.Group();
  project.add(client, folder, task);
  client.position.set(-1.85, -0.22, 0.3);
  folder.position.set(0, 0.54, -0.28);
  task.position.set(1.82, -0.04, 0.24);
  client.rotation.z = 0.12;
  folder.rotation.z = -0.07;
  task.rotation.z = -0.1;

  plate(client, roundedRect(1.48, 0.96, 0.14), paper, 0.15, 0, 0, 0, 0.045);
  plate(client, disc(0.24), lilac, 0.02, -0.38, 0.02, 0.21);
  plate(client, disc(0.085), purple, 0.016, -0.38, 0.10, 0.255);
  plate(client, roundedRect(0.27, 0.12, 0.06), purple, 0.016, -0.38, -0.085, 0.255);
  for (const [w, y] of [[0.52, 0.10], [0.34, -0.09]]) {
    plate(client, roundedRect(w, 0.055, 0.027), 0x907aa6, 0.015, w / 2 - 0.03, y, 0.20);
  }
  plate(folder, roundedRect(1.28, 1.20, 0.19), lilac, 0.21, 0, 0, 0, 0.055);
  plate(folder, roundedRect(0.41, 0.24, 0.045), purple, 0.035, -0.17, 0.19, 0.29);
  plate(folder, roundedRect(0.81, 0.48, 0.075), purple, 0.055, 0, -0.065, 0.30);
  plate(folder, roundedRect(0.79, 0.37, 0.055), 0xb690ec, 0.045, 0, -0.11, 0.38).rotation.x = 0.17;

  plate(task, roundedRect(1.11, 1.08, 0.16), paper, 0.18, 0, 0, 0, 0.05);
  const checkbox = roundedRect(0.49, 0.49, 0.09);
  checkbox.holes.push(roundedRect(0.40, 0.40, 0.06));
  plate(task, checkbox, 0x9577b8, 0.02, 0, 0.07, 0.24, 0.008);
  plate(task, roundedRect(0.45, 0.05, 0.025), lilac, 0.015, 0, -0.31, 0.24);
  const mark = new THREE.Shape([[-0.18,0],[-0.12,0.06],[-0.04,-0.025],[0.18,0.20],
    [0.24,0.14],[-0.04,-0.14]].map(([x,y]) => new THREE.Vector2(x,y)));
  const tick = plate(task, mark, purple, 0.035, 0, 0.07, 0.29);

  // The return leg passes below the tiles so the pulse can loop without resetting.
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.85,-0.71,0.28), new THREE.Vector3(-1.02,-0.55,0.40),
    new THREE.Vector3(0,-0.09,-0.19), new THREE.Vector3(1.05,-0.11,-0.15),
    new THREE.Vector3(1.82,-0.61,0.24), new THREE.Vector3(1.05,-1.03,0.13),
    new THREE.Vector3(-0.2,-1.14,0.33), new THREE.Vector3(-1.54,-1.02,0.52),
  ], true);
  const railMaterial = new THREE.MeshStandardMaterial({ color: 0xbda2d9, roughness: 0.46 });
  project.add(new THREE.Mesh(new THREE.TubeGeometry(path, 160, 0.043, 10, true), railMaterial));
  const pulseMaterial = new THREE.MeshStandardMaterial({ color: purple, emissive: 0x822dff, emissiveIntensity: 0.65 });
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 16), pulseMaterial);
  project.add(pulse);
  function animate(seconds: number) {
    const t = (seconds % 8) / 8;
    const wave = Math.sin(t * Math.PI * 2);
    project.rotation.set(0.13 + wave * 0.045, -0.33 + wave * 0.08, 0.028 * wave);
    project.position.y = wave * 0.055;
    path.getPoint(t, pulse.position);
    const arrival = THREE.MathUtils.smoothstep(t, 0.47, 0.56) * (1 - THREE.MathUtils.smoothstep(t, 0.78, 0.92));
    task.rotation.y = -0.17 + arrival * 0.62;
    tick.visible = arrival > 0;
    tick.scale.setScalar(arrival);
  }
  return { project, animate, dispose() { dispose(); railMaterial.dispose(); pulseMaterial.dispose(); } };
}

export function mountProject(host: HTMLElement) {
  return mountSculpture(host, createRoute, 2.95, 1.65, 5);
}
