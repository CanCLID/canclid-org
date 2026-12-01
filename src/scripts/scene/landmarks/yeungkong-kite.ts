import * as THREE from 'three';
import type { createGungbatKit } from '../kit';
import { KITE_TOW, makeLingzhiKite } from './lingzhi-sail';
import { makeDragonKite } from './dragon-kite';
import { GOLDFISH_TOW, makeGoldfishKite } from './goldfish-kite';

type Kit = ReturnType<typeof createGungbatKit>['ctx'];
type FlyingSight = { anchor: THREE.Object3D; targets: THREE.Object3D[] };

// Offsets from the actual 鴛鴦湖 field are in model space. Negative z flies inland,
// north of the 陽江 city mark, at both the desktop and the larger phone scale.
export function buildYeungkongKites(ctx: Kit) {
  const field = new THREE.Group();
  const [x, z] = ctx.S.kiteField;
  field.position.set(x, 0.002, z);
  field.scale.setScalar(ctx.FS);
  ctx.scene.add(field);

  const lingzhi = makeLingzhiKite();
  const dragon = makeDragonKite();
  const fish = makeGoldfishKite();
  field.add(lingzhi, dragon.model, fish.model);
  lingzhi.name = 'yeungkong-kite-sail';
  dragon.model.name = 'yeungkong-kite-dragon';
  fish.model.name = 'yeungkong-kite-goldfish';
  lingzhi.scale.setScalar(0.145);
  dragon.model.scale.setScalar(0.42);
  fish.model.scale.setScalar(0.16);

  // Each name follows its own kite. Thin invisible volumes make even the fine paper fins
  // selectable on a phone. The dragon's moving train can also be picked cell by cell.
  const sights = new Map<string, FlyingSight>();
  const hitMaterial = new THREE.MeshBasicMaterial();
  function register(id: string, model: THREE.Group, height: number, shape: THREE.BufferGeometry, extra: THREE.Object3D[] = []) {
    model.rotation.order = 'YXZ';
    const anchor = new THREE.Object3D();
    anchor.position.y = height;
    const target = new THREE.Mesh(shape, hitMaterial);
    target.visible = false;
    model.add(anchor, target);
    sights.set(id, { anchor, targets: [target, ...extra] });
  }
  register('lingzhiKite', lingzhi, 0.55, new THREE.BoxGeometry(1.18, 1.22, 0.18));
  register('dragonKite', dragon.model, 0.17, new THREE.SphereGeometry(0.18, 10, 8), dragon.targets);
  register('goldfishKite', fish.model, 0.55, new THREE.BoxGeometry(1.1, 1.22, 0.26));

  // One indexed draw for the three flying lines. Each leads southwest to a fixed
  // point on the field; the other end follows the knot where the kite's bridle meets.
  const lines = [
    { kite: lingzhi, tow: KITE_TOW, ground: new THREE.Vector3(-0.60, 0, 0.18) },
    { kite: dragon.model, tow: dragon.tow, ground: new THREE.Vector3(-0.42, 0, -0.05) },
    { kite: fish.model, tow: GOLDFISH_TOW, ground: new THREE.Vector3(-0.10, 0, -0.17) },
  ];
  const steps = 8;
  const positions = new THREE.BufferAttribute(new Float32Array(lines.length * (steps + 1) * 3), 3);
  positions.setUsage(THREE.DynamicDrawUsage);
  const threads = new THREE.BufferGeometry().setAttribute('position', positions);
  const indices: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    const start = i * (steps + 1);
    for (let j = 0; j < steps; j++) indices.push(start + j, start + j + 1);
  }
  threads.setIndex(indices);
  const strings = new THREE.LineSegments(threads, new THREE.LineBasicMaterial({
    color: 0x695a47, transparent: true, opacity: 0.82, depthWrite: false,
  }));
  strings.name = 'yeungkong-kite-strings';
  field.add(strings);

  const knot = new THREE.Vector3();
  function updateStrings(gust: number) {
    let vertex = 0;
    for (const { kite, tow, ground } of lines) {
      knot.copy(tow).multiply(kite.scale).applyQuaternion(kite.quaternion).add(kite.position);
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        const bend = 4 * t * (1 - t); // wind and sag vanish at both tied ends
        positions.setXYZ(vertex++,
          THREE.MathUtils.lerp(ground.x, knot.x, t) + bend * (0.005 + gust * 0.003),
          THREE.MathUtils.lerp(ground.y, knot.y, t) - bend * (0.012 - gust * 0.004),
          THREE.MathUtils.lerp(ground.z, knot.z, t));
      }
    }
    positions.needsUpdate = true;
  }

  let lastTime = -1;
  function update(time: number) {
    if (time === lastTime) return;
    lastTime = time;
    const gust = Math.sin(time * 0.85);
    const drift = Math.sin(time * 0.53 + 0.4);
    lingzhi.position.set(-0.46 + drift * 0.016, 0.13 + gust * 0.012, -0.10 + drift * 0.012);
    lingzhi.rotation.set(-0.48 - gust * 0.09, -0.42 + drift * 0.18, -0.18 + Math.sin(time * 1.14) * 0.12);

    const lift = Math.sin(time * 0.63 + 1.3);
    dragon.model.position.set(-0.21 + drift * 0.012, 0.125 + lift * 0.011, -0.17);
    dragon.model.rotation.set(-0.20, -0.42 + lift * 0.06, 0.05 + gust * 0.04);
    dragon.update(time);

    const bank = Math.sin(time * 0.92 + 2.1);
    fish.model.position.set(0.10 + bank * 0.018, 0.13 + drift * 0.014, -0.26 - gust * 0.01);
    fish.model.rotation.set(-0.54 + drift * 0.08, -0.31 + bank * 0.15, -0.30 + lift * 0.13);
    fish.update(time);
    updateStrings(gust);
  }

  update(0); // also the settled pose when reduced motion is enabled
  threads.computeBoundingSphere();
  threads.boundingSphere!.radius += 0.06; // covers the knot travel through the wind cycle
  return { sights, update };
}
