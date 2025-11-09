// Explosion.ts
import * as THREE from 'three';

type ExplosionOpts = {
  count?: number;
  radius?: number;
  speed?: number;
  size?: number;
  colour?: THREE.ColorRepresentation;
  gravity?: number;
  drag?: number;
  lifetime?: number;
};

const explosions: {
  obj: THREE.Points;
  vel: Float32Array;
  life: number;
  lifetime: number;
}[] = [];

export function createExplosion(
  scene: THREE.Scene,
  origin: THREE.Vector3,
  {
    count = 400,
    radius = 0.1,
    speed = 4,
    size = 12,
    colour = 0x000000,
    lifetime = 1.2,
  }: ExplosionOpts = {},
) {
  // Geometry
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    // Spawn in a tiny sphere
    const r = Math.cbrt(Math.random()) * radius;
    const dir = new THREE.Vector3().randomDirection();
    const spawn = dir.clone().multiplyScalar(r).add(origin);
    pos[i * 3 + 0] = spawn.x;
    pos[i * 3 + 1] = spawn.y;
    pos[i * 3 + 2] = spawn.z;

    // Velocity roughly outwards with a bit of randomness
    const v = dir.multiplyScalar(speed * (0.7 + 0.6 * Math.random()));
    vel[i * 3 + 0] = v.x;
    vel[i * 3 + 1] = v.y;
    vel[i * 3 + 2] = v.z;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  (geo.getAttribute('position') as THREE.BufferAttribute).setUsage(
    THREE.DynamicDrawUsage,
  );

  const mat = new THREE.PointsMaterial({
    size,
    color: colour,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  explosions.push({ obj: points, vel, life: 0, lifetime });
}

export function updateExplosions(dt: number) {
  for (let i = explosions.length - 1; i >= 0; i--) {
    const e = explosions[i];
    const geo = e.obj.geometry as THREE.BufferGeometry;
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;

    const mat = e.obj.material as THREE.PointsMaterial;
    e.life += dt;
    const t = e.life / e.lifetime;
    mat.opacity = 1 - Math.min(t, 1);

    const drag = 1 - 0.25 * dt;
    for (let p = 0; p < pos.count; p++) {
      const i3 = p * 3;
      e.vel[i3 + 0] *= 1 - 0.25 * dt;
      e.vel[i3 + 1] = e.vel[i3 + 1] * drag - 20 * dt;
      e.vel[i3 + 2] *= 1 - 0.25 * dt;
      pos.array[i3 + 0] += e.vel[i3 + 0] * dt;
      pos.array[i3 + 1] += e.vel[i3 + 1] * dt;
      pos.array[i3 + 2] += e.vel[i3 + 2] * dt;
    }
    pos.needsUpdate = true;

    if (e.life >= e.lifetime) {
      e.obj.parent?.remove(e.obj);
      (e.obj.material as THREE.Material).dispose();
      e.obj.geometry.dispose();
      explosions.splice(i, 1);
    }
  }
}
