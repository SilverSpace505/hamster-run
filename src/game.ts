import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/Addons.js';
import { createWheelGeometry } from './wheel';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { keys } from './input';

import { createExplosion, updateExplosions } from './explosion';

import {
  first,
  saveBiscuits,
  totalBiscuits,
  scene as wscene,
} from './state.ts';

const bg = document.getElementById('bg') as HTMLAudioElement;

const menuDiv = document.getElementById('menu') as HTMLDivElement;

const gameDiv = document.getElementById('game') as HTMLDivElement;

const diedDiv = document.getElementById('died') as HTMLDivElement;
const lostBiscuits = document.getElementById(
  'lostBiscuits',
) as HTMLParagraphElement;

const centerDiv = document.getElementById('center') as HTMLDivElement;
const pausedDiv = document.getElementById('continue') as HTMLDivElement;

const progressBar = document.getElementById('progress') as HTMLDivElement;

const gameMsgBox = document.getElementById('status');
const scene = new THREE.Scene();
const tcamera = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };

const continueBtn = document.getElementById('continueBtn') as HTMLButtonElement;
const storeBtn = document.getElementById('storeBtn') as HTMLButtonElement;

const retryBtn = document.getElementById('retryBtn') as HTMLButtonElement;
const menuBtn = document.getElementById('menuBtn') as HTMLButtonElement;

const currentLevel = document.getElementById(
  'currentLevel',
) as HTMLParagraphElement;
const nextLevel = document.getElementById('nextLevel') as HTMLParagraphElement;

const hamsterVelocity = new THREE.Vector3();

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000,
);

camera.rotation.order = 'YXZ';

camera.position.set(9, -3, 15);
camera.rotation.y = Math.PI / 4;
camera.rotation.x = Math.PI / 8;

tcamera.pos.copy(camera.position);
tcamera.quat.copy(camera.quaternion);

let cameraSpeed = 3;

//

const levelSpeeds = [1, 1.1, 1.2];
const goals = [10, 20, 30];
// const goals = [1, 1, 1];
let s = 0;
const starts: number[] = [];
for (let i = 0; i < goals.length; i++) {
  if (i > 0) s += goals[i - 1];
  starts[i] = s;
}

//

let level = 1;

scene.add(camera);

const clock = new THREE.Clock();

scene.background = new THREE.Color('#bbeaff');

export const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = false; //can change if needed, but too cluttered with on rn
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const controls = new PointerLockControls(camera, document.body);
scene.add(controls.object);

const fvelocity = new THREE.Vector3();

const light = new THREE.AmbientLight(0x555555, 2 * 2);
scene.add(light);

const dirLight = new THREE.DirectionalLight(0xffffff, 1 * 2);
dirLight.position.set(10, 50, 10);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 200;
dirLight.shadow.camera.left = -100;
dirLight.shadow.camera.right = 100;
dirLight.shadow.camera.top = 100;
dirLight.shadow.camera.bottom = -100;
scene.add(dirLight);

//const helper = new THREE.CameraHelper(dirLight.shadow.camera);

//scene.add(helper);

let paused = false;

let wheelSpeedMul = 1;
let wheelSpeed = 1;

let hamster: THREE.Group;

const loader = new GLTFLoader();
loader.load('/hemster.glb', (gltf) => {
  const model = gltf.scene;
  const mesh = model.children[0] as THREE.Mesh;
  const material = mesh.material as THREE.MeshStandardMaterial;
  const brightness = 2;
  material.color = new THREE.Color(brightness, brightness, brightness);
  model.position.set(-2, -4, 0);
  scene.add(model);
  model.scale.set(0.3, 0.3, 0.3);
  model.rotation.y = -Math.PI / 2;
  model.castShadow = true;
  model.receiveShadow = true;
  model.position.y = -3.9;
  hamster = model;
});

let mousetrapModel: THREE.Group<THREE.Object3DEventMap>;
let biscuitModel: THREE.Group<THREE.Object3DEventMap>;
let carModel: THREE.Group<THREE.Object3DEventMap>;

loader.load('/mousetrap.glb', (gltf) => {
  mousetrapModel = gltf.scene;
  mousetrapModel.scale.set(0.6, 0.6, 0.6);
  // mousetrapModel.rotation.y = -Math.PI / 2;
  // const mesh = model.children[0] as THREE.Mesh;
  // const material = mesh.material as THREE.MeshStandardMaterial;
  // const brightness = 2;
  // material.color = new THREE.Color(brightness, brightness, brightness);
  // model.position.set(-2, -4, 0);

  // scene.add(model);
  // model.scale.set(0.3, 0.3, 0.3);
  // model.rotation.y = -Math.PI / 2;
  // model.castShadow = true;
  // model.position.y = -3.9;
  // hamster = model;
});

loader.load('/biscuit.glb', (gltf) => {
  biscuitModel = gltf.scene;
  const mesh = biscuitModel.children[0] as THREE.Mesh;
  const material = mesh.material as THREE.MeshStandardMaterial;
  material.color = new THREE.Color(3 - 139 / 255, 3 - 69 / 255, 3 - 19 / 255);
  biscuitModel.scale.set(1, 2, 1);
});

loader.load('/car.glb', (gltf) => {
  carModel = gltf.scene;
  carModel.scale.set(0.4, 0.4, 0.4);
});

const textureLoader = new THREE.TextureLoader();
const dennises: THREE.Texture[] = [];
for (let i = 0; i < 25; i++) {
  const dennis = textureLoader.load(`/dennis/Picture${i + 2}.png`);
  dennises.push(dennis);
}

const dennisMat = new THREE.MeshBasicMaterial({
  map: dennises[0],
  side: THREE.FrontSide,
  transparent: true,
});
let curr = 0;
setInterval(() => {
  dennisMat.map = dennises[curr];
  curr = Math.floor(Math.random() * 25);
}, 1000);

let score = 0;

const dennisAttackspeed = 1;
let dennisAttack = false;
let dennisAttackPos = 0;
let dennisAttackCooldown = 0;
let dennisInitial = true;

const dennis = new THREE.Mesh(new THREE.PlaneGeometry(4, 8), dennisMat);
dennis.position.set(7, -3, 6);
dennis.rotation.y = Math.PI / 4;
dennis.renderOrder = 10;
scene.add(dennis);

const dennisMatBad = new THREE.MeshBasicMaterial({
  map: dennises[3],
  side: THREE.FrontSide,
  transparent: true,
});

const dennisBad = new THREE.Mesh(
  new THREE.PlaneGeometry(5 * 1.5, 10 * 1.5),
  dennisMatBad,
);
dennisBad.position.set(-9.5, 2, 8);
dennisBad.rotation.y = -Math.PI / 8;
scene.add(dennisBad);

const box = new THREE.Mesh(
  new THREE.BoxGeometry(20, 20, 20),
  new THREE.MeshStandardMaterial({ color: new THREE.Color(0.5, 0.5, 0.5) }),
);
box.position.y = -5.5 - 11.5;
box.receiveShadow = true;

scene.add(box);
// const mat = new THREE.MeshStandardMaterial({
//   color: new THREE.Color(1, 1, 0),
//   side: THREE.DoubleSide,
// });

//Invisible walls on either side of wheel
// Left wall
// const leftWall = new THREE.Mesh(
//   new THREE.BoxGeometry(20, 20, 0.00001),
//   new THREE.MeshStandardMaterial({ color: '#9D00FF' }),
// );
// const visibleWall = Math.round(Math.random());
// if (visibleWall == 1 ) {
//   leftWall.visible = false;
// } else {
//   leftWall.visible = true;
// }
// leftWall.position.z = -5.01;
// leftWall.receiveShadow = false;
// scene.add(leftWall);
// // Right wall
// const rightWall = new THREE.Mesh(
//   new THREE.BoxGeometry(20, 20, 0.00001),
//   new THREE.MeshStandardMaterial({ color: '#ff00ff' }),
// );
// if (visibleWall == 1) {
//   rightWall.visible = false;
// } else {
//   rightWall.visible = true;
// }
// rightWall.position.z = 5.01;
// rightWall.receiveShadow = false;
// scene.add(rightWall);

const room = new THREE.Mesh(
  new THREE.BoxGeometry(100, 100, 100),
  new THREE.MeshStandardMaterial({
    // color: `rgba(${121 * 2}, ${99 * 2}, ${57 * 2}, 1)`,
    side: THREE.DoubleSide,
    map: dennises[0],
    transparent: true,
  }),
);
room.material.opacity = 0;
scene.add(room);

const wmat = new THREE.MeshStandardMaterial({
  color: new THREE.Color(1, 1, 0),
  side: THREE.DoubleSide,
});

const wheel = new THREE.Mesh(createWheelGeometry(10, 10, 60), wmat);
wheel.castShadow = true;
wheel.receiveShadow = true;
wheel.position.y = 5;
wheel.rotation.z = Math.PI;
scene.add(wheel);
const wheelStand = new THREE.Mesh(new THREE.BoxGeometry(1, 20 + 1, 1), wmat);
wheelStand.position.set(0, -5, 6);
scene.add(wheelStand);

const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 11), wmat);
axle.rotateX(Math.PI / 2);
axle.position.y = 5;
scene.add(axle);

const biscuitSpawnrate = 1;
let biscuitSpawncooldown = 0;

const trapSpawnrate = 1;
let trapSpawncooldown = 0;

let biscuits: THREE.Group[] = [];
let traps: THREE.Group[] = [];

function onDie() {
  dead = true;
  cameraSpeed = 3;
  // hamster.removeFromParent();
  if (gameMsgBox) gameMsgBox.innerHTML = 'Biscuits: ' + score;
  gameMsgBox?.classList.remove('die');
  void gameMsgBox?.offsetWidth;
  gameMsgBox?.classList.add('die');
  wheel.attach(hamster);
  centerDiv.style.opacity = '0';

  diedDiv.style.opacity = '1';
  diedDiv.style.pointerEvents = 'auto';

  lostBiscuits.textContent = `You lost ${score} biscuit${score == 1 ? '' : 's'}`;
}

function spawnBiscuit(z: number, rot = Math.PI) {
  if (!biscuitModel) return;
  const biscuit = biscuitModel.clone();
  // const biscuit = new THREE.Mesh(
  //   new THREE.CylinderGeometry(1, 1, 0.2),
  //   new THREE.MeshStandardMaterial({ color: 'rgba(175, 138, 73, 1)' }),
  // );

  rot -= wheel.rotation.z;

  biscuit.rotation.z = rot;

  biscuit.position.set(Math.sin(rot) * 9.7, -Math.cos(rot) * 9.7, z);

  wheel.add(biscuit);

  biscuits.push(biscuit);
}

function manageBiscuits(h: THREE.Vector3, delta: number) {
  for (let i = 0; i < biscuits.length; i++) {
    const biscuit = biscuits[i];
    const w = biscuit.getWorldPosition(new THREE.Vector3());
    if (w.x < 0 && w.x > -5 && w.y > 0) {
      biscuit.removeFromParent();
      biscuits.splice(i, 1);
      i--;
    } else if (h.distanceTo(w) < 2 && !dead && wscene.v == 'game') {
      score++;
      createExplosion(scene, w, {
        count: 50,
        speed: 6,
        size: 0.2,
        colour: '#ac875f',
        lifetime: 1.4,
      });
      if (gameMsgBox) gameMsgBox.innerHTML = 'Biscuits: ' + score;
      gameMsgBox?.classList.remove('bounce');
      void gameMsgBox?.offsetWidth;
      gameMsgBox?.classList.add('bounce');
      biscuit.removeFromParent();
      biscuits.splice(i, 1);
      i--;

      const targetSize = 300 / goals[level - 1];

      const biscuitIcon = document.createElement('img');
      biscuitIcon.src = '/biscuit.png';
      biscuitIcon.style.marginLeft = `${targetSize - 50}px`;
      biscuitIcon.style.top = `${(Math.random() * 2 - 1) * 5 - 15 / 2}px`;
      biscuitIcon.style.rotate = `${Math.random() * Math.PI * 2}rad`;

      progressBar.appendChild(biscuitIcon);

      if (score >= goals[level - 1] + starts[level - 1]) {
        paused = true;
        pausedDiv.style.opacity = '1';
        pausedDiv.style.pointerEvents = 'auto';
      }
    }
  }

  if (!paused) biscuitSpawncooldown -= delta;
  if (biscuitSpawncooldown <= 0) {
    biscuitSpawncooldown = 1 / biscuitSpawnrate / wheelSpeed;

    spawnBiscuit((Math.random() * 2 - 1) * 4.25);
  }
}

function spawnHamstertrap(z: number, rot = Math.PI) {
  if (!mousetrapModel) return;
  const trap = mousetrapModel.clone();
  // const trap = new THREE.Mesh(
  //   new THREE.BoxGeometry(2, 1, 1),
  //   new THREE.MeshStandardMaterial({ color: '#ff00ff' }),
  // );

  rot -= wheel.rotation.z;

  trap.rotation.z = rot;

  trap.rotateOnAxis(new THREE.Vector3(0, 1, 0), -Math.PI / 2);

  trap.position.set(Math.sin(rot) * 9.85, -Math.cos(rot) * 9.85, z);

  wheel.add(trap);

  traps.push(trap);
}

function manageHamstertraps(h: THREE.Vector3, delta: number) {
  for (let i = 0; i < traps.length; i++) {
    const trap = traps[i];
    const w = trap.getWorldPosition(new THREE.Vector3());
    if (w.x < 0 && w.x > -5 && w.y > 0) {
      trap.removeFromParent();
      traps.splice(i, 1);
      i--;
    } else if (h.distanceTo(w) < 1.75 && !dead && wscene.v == 'game') {
      onDie();
      if (gameMsgBox) gameMsgBox.innerHTML = 'You died!';
      trap.removeFromParent();
      traps.splice(i, 1);
      i--;
    }
  }

  if (!paused) trapSpawncooldown -= delta;
  if (trapSpawncooldown <= 0) {
    trapSpawncooldown = 1 / trapSpawnrate / wheelSpeed;

    let z = (Math.random() * 2 - 1) * 4.25;
    let tries = 0;
    while (
      biscuits.length > 0 &&
      Math.abs(z - biscuits[biscuits.length - 1].position.z) < 2 &&
      tries < 10
    ) {
      z = (Math.random() * 2 - 1) * 4.25;
      tries++;
    }

    spawnHamstertrap(z);
  }
}

let cars: THREE.Group[] = [];
function spawnCar(z: number, rot = Math.PI) {
  if (!carModel) return;
  const car = carModel.clone();
  // const trap = new THREE.Mesh(
  //   new THREE.BoxGeometry(2, 1, 1),
  //   new THREE.MeshStandardMaterial({ color: '#ff00ff' }),
  // );

  rot -= wheel.rotation.z;

  car.rotation.z = rot;

  car.rotateOnAxis(new THREE.Vector3(0, 1, 0), -Math.PI / 2);

  car.position.set(Math.sin(rot) * 9.5, -Math.cos(rot) * 9.5, z);

  wheel.add(car);

  cars.push(car);
}

function manageCars(h: THREE.Vector3) {
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i];
    const w = car.getWorldPosition(new THREE.Vector3());
    if (w.x < 0 && w.x > -5 && w.y > 0) {
      car.removeFromParent();
      cars.splice(i, 1);
      i--;
    } else if (h.distanceTo(w) < 1.75 && !dead && wscene.v == 'game') {
      onDie();
      if (gameMsgBox) gameMsgBox.innerHTML = 'You died!';
      car.removeFromParent();
      cars.splice(i, 1);
      i--;
    }
  }
}

// for (let i = 0; i < 15; i++) {
//   const hamstertrap = new THREE.Mesh(
//     new THREE.BoxGeometry(1, 0.3, 0.6),
//     new THREE.MeshStandardMaterial({ color: '#f00' }),
//   );
//   hamstertrap.rotation.z = (i / 10) * Math.PI * 2;

//   hamstertrap.position.set(
//     Math.sin((i / 10) * Math.PI * 2) * 9.85,
//     -Math.cos((i / 10) * Math.PI * 2) * 9.85,
//     (Math.random() * 2 - 1) * 4,
//   );

//   wheel.add(hamstertrap);

//   traps.push(hamstertrap);
// }

// no way you're manually typing out hex codes
//it is easier than what rhys was doing
//new THREE.Color(r, g, b) in %
// does TS not automatically give you like, a colour wheel??

let dead = false;
// let deadTicks = 0.01;

// const deadOffset = new THREE.Vector3(0, 4, 0);

//setTimeout(() => (dead = true), 5_000);

let animTime = 0;

export function resetGame() {
  dead = false;
  paused = false;
  level = 1;
  for (const trap of traps) {
    trap.removeFromParent();
  }
  traps = [];
  for (const biscuit of biscuits) {
    biscuit.removeFromParent();
  }
  biscuits = [];
  for (const car of cars) {
    car.removeFromParent();
  }
  cars = [];
  score = 0;
  hamster.position.set(-2, -4, 0);
  hamster.rotation.set(0, -Math.PI / 2, 0);
  progressBar.innerHTML = '';
  if (gameMsgBox) gameMsgBox.textContent = `Biscuits: 0`;
  trapSpawncooldown = 0;
  biscuitSpawncooldown = 0;
  dennisAttack = false;
  dennisAttackCooldown = 0;
  dennisAttackPos = 0;
  dennisInitial = true;
  wheelSpeed = 1;
  wheelSpeedMul = 1;

  gameMsgBox?.classList.remove('die');
  hamster.removeFromParent();
  scene.add(hamster);
  centerDiv.style.opacity = '1';

  currentLevel.textContent = 'Level 1';
  nextLevel.textContent = 'Level 2';

  if (!first.v) {
    bg.currentTime = 0;
    bg.play();
  }

  first.v = false;
}

export function animateGame(delta: number, lastTime: number) {
  animTime += delta * wheelSpeedMul;
  const dt = Math.min(clock.getDelta(), 1 / 30); // clamp for stability
  updateExplosions(dt);
  renderer.render(scene, camera);
  if (hamster) {
    // hamster.rotateX(delta * Math.PI);
    // hamster.rotateZ((delta * Math.PI) / 1.4);

    const h = hamster.getWorldPosition(new THREE.Vector3());
    if (!dead && wscene.v == 'game') {
      manageBiscuits(h, delta);

      manageHamstertraps(h, delta);

      manageCars(h);
    }
    // for (const trap of traps) {
    //   const w = trap.getWorldPosition(new THREE.Vector3());
    //   if (
    //     Math.sqrt((w.x - h.x) ** 2 + (w.y - h.y) ** 2 + (w.z - h.z) ** 2) < 2
    //   ) {
    //     dead = true;
    //     if (gameMsgBox) gameMsgBox.innerHTML += '! You Died!';
    //   }
    // }

    // for (const biscuit of biscuits) {
    //   const w = biscuit.getWorldPosition(new THREE.Vector3());
    //   if (
    //     Math.sqrt((w.x - h.x) ** 2 + (w.y - h.y) ** 2 + (w.z - h.z) ** 2) < 2
    //   ) {
    //     score++;
    //     if (gameMsgBox) gameMsgBox.innerHTML = 'Score: ' + score;
    //   }
    // }

    if (dead) {
      // const pos = new THREE.Vector3();
      // pos.copy(tcamera.pos);
      // pos.add(deadOffset);
      //get "hit" into the camera (but not so the camera is inside the hamster)
      // if (!controls.isLocked) hamster.position.lerp(pos, deadTicks);
      hamster.rotateY((Math.PI / 2) * delta * 5);
      hamster.rotateZ((Math.PI / 3) * delta * 5);
      // deadTicks += 0.005;
      // wheelSpeed += delta * 5;
      wheelSpeed = Math.max(0, Math.min(wheelSpeed, 5));

      if (wscene.v == 'game') {
        tcamera.pos.set(-8, 5, 15);

        tcamera.quat = new THREE.Quaternion();
        tcamera.quat = new THREE.Quaternion()
          .setFromAxisAngle({ x: 0, y: 1, z: 0 }, -Math.PI / 8)
          .multiply(tcamera.quat);

        dennisBad.position.y = 2 + Math.sin(lastTime * 4) / 6;
        dennisBad.rotation.z = Math.sin(lastTime * 2) / 10;
      }
    } else {
      if (!paused) hamster.position.y += Math.sin(animTime * 16) * delta;
      hamster.rotation.z = Math.sin(animTime * 8) * 5 * delta;
      hamster.rotation.y =
        Math.sin(animTime * 8) * 10 * delta -
        Math.PI / 2 -
        hamsterVelocity.z / 30;

      // for (const biscuit of traps) {
      //   const w = biscuit.getWorldPosition(new THREE.Vector3());
      //   if (w.y > 0 && w.x < 3)
      //     biscuit.position.z = (Math.random() * 2 - 1) * 4;
      // }

      const speed = 100 * wheelSpeed;

      if (wscene.v == 'game') {
        const multiplyc = Math.min(
          1,
          Math.max(0, 1 - (1 - 0.5) ** (delta * 1)),
        );
        cameraSpeed += (10 - cameraSpeed) * multiplyc;

        if ((keys.KeyA || keys.ArrowLeft) && !paused) {
          hamsterVelocity.z -= delta * speed;
        }
        if ((keys.KeyD || keys.ArrowRight) && !paused) {
          hamsterVelocity.z += delta * speed;
        }

        const multiply = 1 - (1 - 0.5) ** (delta * 10);

        dennis.rotation.y +=
          ((dennisAttack ? -Math.PI / 2 : -Math.PI + Math.PI / 4) -
            dennis.rotation.y) *
          multiply;

        if (dennisAttack) {
          if (!paused) dennisAttackCooldown -= delta * wheelSpeed;

          if (dennisAttackCooldown <= 0) {
            dennisAttackCooldown =
              (1 / dennisAttackspeed) * (Math.random() * 2 + 1);
            dennisAttackPos = (Math.random() * 2 - 1) * 4.25;
            if (dennisInitial) {
              dennisInitial = false;
            } else {
              spawnCar(dennis.position.z, Math.PI / 3);
            }
          }

          dennis.position.z += (dennisAttackPos - dennis.position.z) * multiply;
        } else {
          dennis.position.z += (6 - dennis.position.z) * multiply;
        }
      }

      const multiply = 1 - (1 - 0.5) ** (delta * 10);

      wheelSpeedMul += ((paused ? 0 : 1) - wheelSpeedMul) * multiply;

      wheelSpeed += (levelSpeeds[level - 1] - wheelSpeed) * multiply;

      hamsterVelocity.multiplyScalar(1 - multiply);

      hamster.position.addScaledVector(hamsterVelocity, delta);

      hamster.position.z = Math.max(-5, Math.min(5, hamster.position.z));
    }

    if (wscene.v != 'game') {
      const multiply = 1 - (1 - 0.5) ** (delta * 10);

      dennis.position.z += (6 - dennis.position.z) * multiply;

      dennis.rotation.y += (Math.PI / 4 - dennis.rotation.y) * multiply;

      tcamera.pos.set(9, -3, 15);

      tcamera.quat = new THREE.Quaternion();
      tcamera.quat = new THREE.Quaternion()
        .setFromAxisAngle({ x: 0, y: 1, z: 0 }, Math.PI / 4)
        .multiply(tcamera.quat);
      tcamera.quat = new THREE.Quaternion()
        .setFromAxisAngle(
          { x: Math.cos(Math.PI / 4), y: 0, z: -Math.sin(Math.PI / 4) },
          Math.PI / 8,
        )
        .multiply(tcamera.quat);
    }

    wheel.rotateZ(
      ((-Math.PI * delta) / 4) *
        wheelSpeed *
        wheelSpeedMul *
        (Math.cbrt(score) / 10 + 1),
    );
    // camera.position.y = hamster.position.y;

    if (!controls.isLocked) {
      if (!dead && wscene.v == 'game') {
        tcamera.pos.set(-4, -2, hamster.position.z);
        tcamera.quat = new THREE.Quaternion();
        tcamera.quat = new THREE.Quaternion()
          .setFromAxisAngle({ x: 0, y: 1, z: 0 }, -Math.PI / 2)
          .multiply(tcamera.quat);
        tcamera.quat = new THREE.Quaternion()
          .setFromAxisAngle(
            { x: Math.cos(Math.PI / 2), y: 0, z: -Math.sin(Math.PI / 2) },
            Math.PI / 8,
          )
          .multiply(tcamera.quat);
      }

      const multiply = 1 - (1 - 0.5) ** (delta * cameraSpeed);

      camera.position.lerp(tcamera.pos, multiply);
      camera.quaternion.slerp(tcamera.quat, multiply);
    }
  }

  if (controls.isLocked) {
    //freecam

    const velocity = new THREE.Vector3();

    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir); // forward
    //dir.y = 0;
    dir.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(camera.up, dir).normalize();

    if (keys.KeyW) velocity.add(dir);
    if (keys.KeyS) velocity.sub(dir);
    if (keys.KeyA) velocity.add(right);
    if (keys.KeyD) velocity.sub(right);

    // up/down
    if (keys.Space) velocity.add(camera.up);
    if (keys.ShiftLeft) velocity.sub(camera.up);

    const multiply = 1 - (1 - 0.5) ** (delta * 10);
    //1 - 1 - (1 - 0.5) ** (delta * 10)
    // = - (0.5) ** (delta * 10)
    velocity.normalize().multiplyScalar(1);

    fvelocity.add(velocity);

    fvelocity.multiplyScalar(1 - multiply);

    const vec = new THREE.Vector3().copy(fvelocity).multiplyScalar(delta);

    controls.object.position.add(vec);
  }

  const multiply = 1 - (1 - 0.5) ** (delta * 10);

  room.material.opacity +=
    ((dennisAttack ? 1 : 0) - room.material.opacity) * multiply;
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.key == '.') {
    controls.lock();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

continueBtn.onclick = () => {
  level++;
  paused = false;
  pausedDiv.style.opacity = '0';
  pausedDiv.style.pointerEvents = 'none';
  continueBtn.blur();

  currentLevel.textContent = `Level ${level}`;
  nextLevel.textContent = `Level ${level + 1}`;

  progressBar.innerHTML = '';

  if (level >= 3) {
    dennisAttack = true;
  }

  if (level > goals.length) {
    const target = Math.round(goals[goals.length - 1] * 1.1);
    const speed = levelSpeeds[levelSpeeds.length - 1] * 1.1;
    starts.push(starts[starts.length - 1] + goals[goals.length - 1]);
    goals.push(target);
    levelSpeeds.push(speed);

    console.log(target, speed);
    console.log(goals, levelSpeeds);
  }
};

storeBtn.onclick = () => {
  paused = false;
  pausedDiv.style.opacity = '0';
  pausedDiv.style.pointerEvents = 'none';
  wscene.v = 'menu';
  storeBtn.blur();
  gameDiv.style.opacity = '0';
  menuDiv.style.opacity = '1';
  menuDiv.style.pointerEvents = 'auto';
  totalBiscuits.v += score;
  saveBiscuits();
  cameraSpeed = 3;
};

retryBtn.onclick = () => {
  resetGame();
  retryBtn.blur();
  diedDiv.style.opacity = '0';
  diedDiv.style.pointerEvents = 'none';
};

menuBtn.onclick = () => {
  wscene.v = 'menu';
  menuBtn.blur();
  gameDiv.style.opacity = '0';
  menuDiv.style.opacity = '1';
  menuDiv.style.pointerEvents = 'auto';
  diedDiv.style.opacity = '0';
  diedDiv.style.pointerEvents = 'none';
};
