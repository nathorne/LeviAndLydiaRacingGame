import * as THREE from 'three';
import { ASSET_URLS } from './assetCache.js';

function createMeadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Vibrant Mario Kart sunny fairytale meadow green
  ctx.fillStyle = '#53c84a';
  ctx.fillRect(0, 0, 512, 512);

  // Painterly bright & darker grass patches
  for (let i = 0; i < 160; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    const r = 14 + (i % 26);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(116, 224, 83, 0.45)' : 'rgba(56, 168, 62, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny scattered meadow daisies
  const flowerColors = ['#fffdf5', '#ffe14d', '#ff82b2', '#82d8ff'];
  for (let i = 0; i < 95; i++) {
    const x = (i * 97 + 19) % 512;
    const y = (i * 179 + 41) % 512;
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDome() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#2a9df4');
  grad.addColorStop(0.45, '#6cd4ff');
  grad.addColorStop(0.75, '#c2f0ff');
  grad.addColorStop(1.0, '#fff4c8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(520, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false })
  );
  return sky;
}

function createCartoonTree(variant = 0) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8a522d });
  const leafPalette = [0x38b847, 0x5bd44a, 0xff8ec6, 0x2ea062, 0xffc145];
  const leafMat = new THREE.MeshLambertMaterial({ color: leafPalette[variant % leafPalette.length] });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 4.2, 7), trunkMat);
  trunk.position.y = 2.1;
  trunk.castShadow = true;
  g.add(trunk);

  if (variant % 3 === 0) {
    // Storybook layered pine
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4.8, 8), leafMat);
    c1.position.y = 5.4;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(2.5, 4.2, 8), leafMat);
    c2.position.y = 8.1;
    c2.castShadow = true;
    g.add(c1, c2);
  } else {
    // Fluffy fairytale lollipop puffs
    const main = new THREE.Mesh(new THREE.SphereGeometry(2.8, 10, 8), leafMat);
    main.position.y = 5.8;
    main.castShadow = true;
    const puff1 = new THREE.Mesh(new THREE.SphereGeometry(1.9, 8, 7), leafMat);
    puff1.position.set(1.8, 5.1, 0.8);
    const puff2 = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 7), leafMat);
    puff2.position.set(-1.7, 5.3, -0.7);
    g.add(main, puff1, puff2);
  }
  return g;
}

function createGiantMushroom(scale = 1) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0, 1.35, 3.2, 10),
    new THREE.MeshLambertMaterial({ color: 0xfff3d6 })
  );
  stem.position.y = 1.6;
  stem.castShadow = true;
  g.add(stem);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(2.7, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    new THREE.MeshLambertMaterial({ color: 0xf23847 })
  );
  cap.position.y = 2.9;
  cap.castShadow = true;
  g.add(cap);

  const spotMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const spotCoords = [
    [1.6, 4.3, 0.5], [-1.5, 4.4, 0.8], [0.2, 5.3, 0.1],
    [0.8, 4.2, -1.6], [-1.1, 4.1, -1.3],
  ];
  for (const [x, y, z] of spotCoords) {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), spotMat);
    spot.position.set(x, y, z);
    g.add(spot);
  }

  g.scale.setScalar(scale);
  return g;
}

function createFairytaleCastle() {
  const castle = new THREE.Group();
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xfff7eb });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xd9c7e8 });
  const roofPink = new THREE.MeshLambertMaterial({ color: 0xff62a8 });
  const roofBlue = new THREE.MeshLambertMaterial({ color: 0x4ca6ff });
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xffd43b });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x874c27 });

  // Green hill mound underneath
  const hill = new THREE.Mesh(
    new THREE.CylinderGeometry(20, 32, 8, 16),
    new THREE.MeshLambertMaterial({ color: 0x45bc4a })
  );
  hill.position.y = 3.5;
  castle.add(hill);

  // Main keep
  const keep = new THREE.Mesh(new THREE.BoxGeometry(20, 16, 18), wallMat);
  keep.position.y = 15;
  keep.castShadow = true;
  castle.add(keep);

  // Arched castle gate
  const gate = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 1), woodMat);
  gate.position.set(0, 10.5, 9.2);
  castle.add(gate);

  // Center tall spire
  const centerTower = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 22, 12), wallMat);
  centerTower.position.y = 26;
  castle.add(centerTower);
  const centerRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 11, 12), roofPink);
  centerRoof.position.y = 42;
  castle.add(centerRoof);
  const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), goldMat);
  topStar.position.y = 48.2;
  castle.add(topStar);

  // Four corner turrets
  for (const sx of [-10, 10]) {
    for (const sz of [-9, 9]) {
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 22, 10), trimMat);
      turret.position.set(sx, 18, sz);
      castle.add(turret);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 8.5, 10), sx > 0 ? roofBlue : roofPink);
      roof.position.set(sx, 33, sz);
      castle.add(roof);

      const flag = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 0.2), goldMat);
      flag.position.set(sx + 1.3, 37.2, sz);
      castle.add(flag);
    }
  }

  return castle;
}

function createStorybookCottage() {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(7, 5, 6),
    new THREE.MeshLambertMaterial({ color: 0xfff0c9 })
  );
  wall.position.y = 2.5;
  wall.castShadow = true;
  g.add(wall);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(6.2, 4.6, 4),
    new THREE.MeshLambertMaterial({ color: 0x9b5de5 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 7.2;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 2.8, 0.3),
    new THREE.MeshLambertMaterial({ color: 0x8f502a })
  );
  door.position.set(0, 1.4, 3.05);
  g.add(door);

  const winMat = new THREE.MeshBasicMaterial({ color: 0xffe875 });
  for (const wx of [-2, 2]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.3), winMat);
    win.position.set(wx, 3.1, 3.05);
    g.add(win);
  }
  return g;
}

function createRainbowArch() {
  const group = new THREE.Group();
  const colors = [0xff4d6d, 0xff9f1c, 0xffe64d, 0x4be36c, 0x4cc9f0, 0x9b5de5];
  colors.forEach((color, idx) => {
    const radius = 115 - idx * 3.4;
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 1.85, 8, 48, Math.PI),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.78 })
    );
    group.add(arc);
  });
  return group;
}

// Cute cartoon watching animals (bunnies, foxes, deer, frogs, squirrels)
function createSpectatorAnimal(kind) {
  const g = new THREE.Group();
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b2240 });
  const flagColors = [0xff4f87, 0xffd43b, 0x38c9ff, 0x5ce65c];
  let flagPivot = null;

  if (kind === 'bunny') {
    const fur = new THREE.MeshLambertMaterial({ color: Math.random() > 0.5 ? 0xfffdf8 : 0xd9b38c });
    const innerEar = new THREE.MeshLambertMaterial({ color: 0xffadc6 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), fur);
    body.position.y = 0.85;
    body.scale.set(0.95, 1.15, 0.9);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), fur);
    head.position.set(0, 1.9, 0.1);
    g.add(body, head);
    for (const sx of [-0.26, 0.26]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.75, 4, 6), fur);
      ear.position.set(sx, 2.75, 0.05);
      ear.rotation.z = sx * -0.35;
      const pink = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.08), innerEar);
      pink.position.set(sx, 2.72, 0.16);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), eyeMat);
      eye.position.set(sx, 2.0, 0.72);
      g.add(ear, pink, eye);
    }
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 7), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    tail.position.set(0, 0.7, -0.82);
    g.add(tail);
  } else if (kind === 'fox') {
    const orange = new THREE.MeshLambertMaterial({ color: 0xf26b21 });
    const cream = new THREE.MeshLambertMaterial({ color: 0xfff4e0 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 0.9, 6, 8), orange);
    body.position.y = 1.0;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), orange);
    head.position.set(0, 2.05, 0.12);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 8), cream);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 1.95, 0.85);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.85, 5, 6), orange);
    tail.position.set(0, 0.85, -0.85);
    tail.rotation.x = -0.8;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), cream);
    tip.position.set(0, 1.25, -1.25);
    g.add(body, head, snout, tail, tip);
    for (const sx of [-0.32, 0.32]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 6), orange);
      ear.position.set(sx, 2.7, 0.08);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), eyeMat);
      eye.position.set(sx * 0.78, 2.15, 0.72);
      g.add(ear, eye);
    }
  } else if (kind === 'deer') {
    const tan = new THREE.MeshLambertMaterial({ color: 0xc98a4b });
    const antlerMat = new THREE.MeshLambertMaterial({ color: 0x6e4726 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 1.7), tan);
    body.position.y = 1.4;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.1, 7), tan);
    neck.position.set(0, 2.25, 0.55);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 9, 7), tan);
    head.position.set(0, 2.85, 0.72);
    g.add(body, neck, head);
    for (const sx of [-0.35, 0.35]) {
      for (const sz of [-0.55, 0.55]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 1.1, 6), tan);
        leg.position.set(sx, 0.55, sz);
        g.add(leg);
      }
      const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.75, 5), antlerMat);
      antler.position.set(sx * 0.75, 3.45, 0.65);
      antler.rotation.z = sx * -0.5;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
      eye.position.set(sx * 0.6, 2.9, 1.18);
      g.add(antler, eye);
    }
  } else {
    // Cheerful fairytale green frog
    const green = new THREE.MeshLambertMaterial({ color: 0x4cd93b });
    const belly = new THREE.MeshLambertMaterial({ color: 0xdcf787 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), green);
    body.position.y = 0.75;
    body.scale.set(1.15, 0.85, 1.0);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 7), belly);
    chest.position.set(0, 0.65, 0.45);
    g.add(body, chest);
    for (const sx of [-0.38, 0.38]) {
      const eyeBump = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), green);
      eyeBump.position.set(sx, 1.45, 0.35);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), eyeMat);
      eye.position.set(sx, 1.5, 0.58);
      g.add(eyeBump, eye);
    }
  }

  // Cheerful waving pennant flag on bunnies & foxes
  if (kind === 'bunny' || kind === 'fox') {
    flagPivot = new THREE.Group();
    flagPivot.position.set(0.8, 1.2, 0.25);
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.8, 5),
      new THREE.MeshLambertMaterial({ color: 0x7c4d2b })
    );
    stick.position.y = 0.85;
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 0.95, 3),
      new THREE.MeshLambertMaterial({ color: flagColors[Math.floor(Math.random() * flagColors.length)] })
    );
    flag.rotation.z = -Math.PI / 2;
    flag.position.set(0.45, 1.45, 0);
    flagPivot.add(stick, flag);
    g.add(flagPivot);
  }

  g.scale.setScalar(1.35);
  return { group: g, flagPivot };
}

// Cartoon Bird (both flying flock & perched birds watching the race!)
function createCartoonBird(colorHex) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: colorHex });
  const beakMat = new THREE.MeshLambertMaterial({ color: 0xffb703 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b2240 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 7), bodyMat);
  body.scale.set(0.9, 0.85, 1.35);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 7), bodyMat);
  head.position.set(0, 0.28, 0.55);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.24, 0.98);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.55), bodyMat);
  tail.position.set(0, 0.12, -0.82);
  tail.rotation.x = 0.25;

  for (const sx of [-0.18, 0.18]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 5), eyeMat);
    eye.position.set(sx, 0.36, 0.82);
    g.add(eye);
  }

  const wingGeo = new THREE.BoxGeometry(0.95, 0.09, 0.45);
  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-0.42, 0.15, 0.05);
  const leftWing = new THREE.Mesh(wingGeo, bodyMat);
  leftWing.position.x = -0.42;
  leftWingPivot.add(leftWing);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.42, 0.15, 0.05);
  const rightWing = new THREE.Mesh(wingGeo, bodyMat);
  rightWing.position.x = 0.42;
  rightWingPivot.add(rightWing);

  g.add(body, head, beak, tail, leftWingPivot, rightWingPivot);
  return { group: g, leftWingPivot, rightWingPivot };
}

export class FairytaleWorld {
  constructor(scene, track, textureLoader) {
    this.scene = scene;
    this.track = track;
    this.group = new THREE.Group();
    this.spectators = [];
    this.flyingBirds = [];
    this.perchedBirds = [];
    this.clouds = [];
    this.butterflies = [];

    this.buildSkyAndGround();
    this.buildLandmarks();
    this.buildRoadsidePropsAndAnimals(textureLoader);
    this.buildFlyingBirds();
    this.scene.add(this.group);
  }

  buildSkyAndGround() {
    this.group.add(createSkyDome());

    // Bright fairytale meadow floor
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(480, 48),
      new THREE.MeshLambertMaterial({ map: createMeadowTexture() })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Gentle pastel-green rolling hills safely around the outer horizon (never overlapping the track!)
    const hillMat1 = new THREE.MeshLambertMaterial({ color: 0x4bc250 });
    const hillMat2 = new THREE.MeshLambertMaterial({ color: 0x67d95c });
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const rad = 42 + (i % 4) * 14;
      const footprint = rad * 1.25;
      let dist = 280 + (i % 3) * 35;
      let hx = Math.cos(ang) * dist;
      let hz = Math.sin(ang) * dist;
      while (this.track.isNearRoad(hx, hz, footprint + 28) && dist < 410) {
        dist += 20;
        hx = Math.cos(ang) * dist;
        hz = Math.sin(ang) * dist;
      }
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        i % 2 === 0 ? hillMat1 : hillMat2
      );
      hill.position.set(hx, -2, hz);
      hill.scale.set(1.2, 0.45 + (i % 3) * 0.14, 1.2);
      this.group.add(hill);
    }

    // Fluffy stylized clouds drifting across the sky
    const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    for (let i = 0; i < 18; i++) {
      const cloud = new THREE.Group();
      for (let p = 0; p < 4; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(5 + (p % 2) * 2.5, 9, 7), cloudMat);
        puff.position.set((p - 1.5) * 4.2, (p % 2) * 1.6, ((p * 3) % 2 - 0.5) * 2);
        cloud.add(puff);
      }
      const ang = (i / 18) * Math.PI * 2;
      const dist = 90 + (i % 4) * 58;
      cloud.position.set(Math.cos(ang) * dist, 58 + (i % 3) * 14, Math.sin(ang) * dist);
      this.clouds.push({ mesh: cloud, speed: 1.2 + (i % 3) * 0.5 });
      this.group.add(cloud);
    }

    // Giant Rainbow arching high over Fairytale Land
    const rainbow = createRainbowArch();
    rainbow.position.set(16, -2, -138);
    rainbow.rotation.y = 0.22;
    this.group.add(rainbow);
  }

  buildLandmarks() {
    // Fairytale Castle overlooking the Toadstool & Pond bend
    const castle = createFairytaleCastle();
    castle.position.set(158, 0, -118);
    castle.rotation.y = -0.7;
    this.group.add(castle);

    // Sparkling Fairy Pond inside the east loop
    const pondGroup = new THREE.Group();
    pondGroup.position.set(66, 0.08, -46);
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(24, 24, 0.25, 24),
      new THREE.MeshLambertMaterial({ color: 0x3ec8ff })
    );
    const shore = new THREE.Mesh(
      new THREE.CylinderGeometry(26.5, 27.5, 0.16, 24),
      new THREE.MeshLambertMaterial({ color: 0xf4de9b })
    );
    pondGroup.add(shore, water);

    // Lily pads & pink blossoms on the pond
    const padMat = new THREE.MeshLambertMaterial({ color: 0x3bb54a });
    const lotusMat = new THREE.MeshLambertMaterial({ color: 0xff7eb9 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = 6 + (i % 3) * 5.2;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.12, 10), padMat);
      pad.position.set(Math.cos(a) * r, 0.18, Math.sin(a) * r);
      pondGroup.add(pad);
      if (i % 2 === 0) {
        const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 5), lotusMat);
        lotus.position.set(Math.cos(a) * r, 0.45, Math.sin(a) * r);
        pondGroup.add(lotus);
      }
    }
    this.group.add(pondGroup);

    // Storybook cottages nestled in the meadows
    const cottageCoords = [
      [-65, 0, 50, 0.8],
      [62, 0, 62, -0.9],
      [-74, 0, -68, 0.4],
      [152, 0, 22, -1.4],
    ];
    for (const [x, y, z, rot] of cottageCoords) {
      if (!this.track.isNearRoad(x, z, 19)) {
        const c = createStorybookCottage();
        c.position.set(x, y, z);
        c.rotation.y = rot;
        this.group.add(c);
      }
    }
  }

  buildRoadsidePropsAndAnimals(textureLoader) {
    // 1. Place cheering animal spectator zones along the track!
    const fenceMat = new THREE.MeshLambertMaterial({ color: 0xa46638 });
    const animalKinds = ['bunny', 'fox', 'deer', 'frog'];

    // Distribute 34 adorable watching animals right along the track edges facing the road!
    const spectatorFractions = [
      0.02, 0.05, 0.12, 0.17, 0.21, 0.25, 0.29, 0.34,
      0.40, 0.45, 0.62, 0.66, 0.70, 0.75, 0.79, 0.83, 0.88, 0.93, 0.97,
    ];

    spectatorFractions.forEach((frac, idx) => {
      const s = frac * this.track.totalLength;
      const sample = this.track.sampleAtDistance(s);
      if (sample.isBridge || sample.isTunnel || sample.pos.y > 2.2) return;

      for (const side of [-1, 1]) {
        if ((idx + (side > 0 ? 1 : 0)) % 2 !== 0 && idx % 3 !== 0) continue;
        const offset = side * (this.track.halfWidth + 4.8);
        const pos = sample.pos.clone().addScaledVector(sample.right, offset);
        if (this.track.isNearRoad(pos.x, pos.z, this.track.halfWidth + 2.5)) continue;

        const kind = animalKinds[(idx + (side > 0 ? 2 : 0)) % animalKinds.length];
        const { group: animal, flagPivot } = createSpectatorAnimal(kind);
        animal.position.set(pos.x, 0, pos.z);
        animal.lookAt(sample.pos.x, 0, sample.pos.z);
        this.group.add(animal);

        this.spectators.push({
          mesh: animal,
          flagPivot,
          baseY: 0,
          phase: idx * 1.3 + side,
          pos: animal.position,
        });

        // Cute low wooden fence rail behind/beside spectators
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.5, 0.45), fenceMat);
        const fencePos = sample.pos.clone().addScaledVector(sample.right, side * (this.track.halfWidth + 2.9));
        post.position.set(fencePos.x, 0.75, fencePos.z);
        this.group.add(post);

        // Add perched cartoon birds on some spectator fence posts!
        if (idx % 3 === 0) {
          const birdColors = [0x38b6ff, 0xff4d6d, 0xffd166, 0xa855f7];
          const perched = createCartoonBird(birdColors[idx % birdColors.length]);
          perched.group.position.set(fencePos.x, 1.95, fencePos.z);
          perched.group.lookAt(sample.pos.x, 1.95, sample.pos.z);
          perched.group.scale.setScalar(1.05);
          this.group.add(perched.group);
          this.perchedBirds.push({ ...perched, phase: idx * 2.1, baseY: 1.95 });
        }
      }
    });

    // Perched colorful birds watching from the top of the Overpass Bridge railings!
    const birdPalette = [0x38b6ff, 0xff4d6d, 0xffd166, 0x5ce65c];
    for (let i = -3; i <= 3; i++) {
      const s = this.track.wrapS(this.track.bridgeS + i * 11);
      const sample = this.track.sampleAtDistance(s);
      const side = i % 2 === 0 ? 1 : -1;
      const pPos = sample.pos.clone().addScaledVector(sample.right, side * (this.track.halfWidth + 0.45));
      const perched = createCartoonBird(birdPalette[Math.abs(i) % birdPalette.length]);
      perched.group.position.set(pPos.x, pPos.y + 2.45, pPos.z);
      perched.group.lookAt(sample.pos.x, pPos.y + 2.45, sample.pos.z);
      this.group.add(perched.group);
      this.perchedBirds.push({ ...perched, phase: i * 1.7, baseY: pPos.y + 2.45 });
    }

    // 2. Scatter Giant Toadstool Mushrooms & Enchanted Fairytale Trees across the land!
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 115; i++) {
      const x = (rand() - 0.5) * 370;
      const z = (rand() - 0.5) * 340;
      // Keep away from road, castle, and pond
      if (this.track.isNearRoad(x, z, 16.5)) continue;
      if (Math.hypot(x - 66, z + 46) < 28) continue;
      if (Math.hypot(x - 158, z + 118) < 34) continue;

      if (i % 4 === 0) {
        const mush = createGiantMushroom(0.85 + rand() * 0.95);
        mush.position.set(x, 0, z);
        mush.rotation.y = rand() * Math.PI * 2;
        this.group.add(mush);
      } else {
        const tree = createCartoonTree(i);
        tree.position.set(x, 0, z);
        const sc = 0.85 + rand() * 0.8;
        tree.scale.setScalar(sc);
        tree.rotation.y = rand() * Math.PI * 2;
        this.group.add(tree);
      }
    }

    // 3. Cartoon "BEWARE OF ANGRY GOAT!" Roadside Warning Sign right before the Goat Crossing!
    const signS = this.track.wrapS(this.track.goatS - 44);
    const signSample = this.track.sampleAtDistance(signS);
    const signPos = signSample.pos.clone().addScaledVector(signSample.right, this.track.halfWidth + 2.6);
    const signGroup = new THREE.Group();
    signGroup.position.set(signPos.x, signPos.y, signPos.z);
    signGroup.lookAt(signSample.pos.clone().sub(signSample.tangent.clone().multiplyScalar(25)));

    const signPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.3, 5.2, 7),
      new THREE.MeshLambertMaterial({ color: 0x7a4822 })
    );
    signPost.position.y = 2.6;
    signGroup.add(signPost);

    const diamondBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 3.4, 0.32),
      new THREE.MeshLambertMaterial({ color: 0xffd43b })
    );
    diamondBoard.rotation.z = Math.PI / 4;
    diamondBoard.position.y = 5.2;
    signGroup.add(diamondBoard);

    const goatTex = textureLoader.load(ASSET_URLS.goat);
    goatTex.colorSpace = THREE.SRGBColorSpace;
    const goatBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 2.8),
      new THREE.MeshBasicMaterial({ map: goatTex, transparent: true })
    );
    goatBadge.position.set(0, 5.2, 0.2);
    signGroup.add(goatBadge);

    this.group.add(signGroup);
  }

  buildFlyingBirds() {
    const colors = [0x38b6ff, 0xff4d6d, 0xffd166, 0x5ce65c, 0xff85c0];
    for (let i = 0; i < 16; i++) {
      const bird = createCartoonBird(colors[i % colors.length]);
      bird.group.scale.setScalar(1.35 + (i % 3) * 0.25);
      this.group.add(bird.group);
      this.flyingBirds.push({
        ...bird,
        centerX: ((i % 4) - 1.5) * 65,
        centerZ: (Math.floor(i / 4) - 1.5) * 58,
        radius: 36 + (i % 5) * 14,
        height: 20 + (i % 4) * 6.5,
        speed: 0.38 + (i % 4) * 0.11,
        angle: (i / 16) * Math.PI * 2,
        flapSpeed: 8 + (i % 3) * 2.5,
      });
    }
  }

  update(dt, elapsed, karts) {
    // Drift clouds gently
    for (const c of this.clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 260) c.mesh.position.x = -260;
    }

    // Animate flying fairytale birds flapping overhead
    for (const b of this.flyingBirds) {
      b.angle += b.speed * dt;
      const nx = b.centerX + Math.cos(b.angle) * b.radius;
      const nz = b.centerZ + Math.sin(b.angle) * b.radius;
      const ny = b.height + Math.sin(elapsed * 2.2 + b.angle) * 2.4;

      const aheadAngle = b.angle + 0.08;
      const ax = b.centerX + Math.cos(aheadAngle) * b.radius;
      const az = b.centerZ + Math.sin(aheadAngle) * b.radius;

      b.group.position.set(nx, ny, nz);
      b.group.lookAt(ax, ny, az);

      const flap = Math.sin(elapsed * b.flapSpeed + b.angle * 3) * 0.65;
      b.leftWingPivot.rotation.z = flap;
      b.rightWingPivot.rotation.z = -flap;
    }

    // Perched birds hop & flutter happily
    for (const pb of this.perchedBirds) {
      const hop = Math.max(0, Math.sin(elapsed * 4.5 + pb.phase));
      pb.group.position.y = pb.baseY + hop * 0.45;
      const flutter = Math.sin(elapsed * 12 + pb.phase) * 0.35;
      pb.leftWingPivot.rotation.z = flutter;
      pb.rightWingPivot.rotation.z = -flutter;
    }

    // Cheering woodland animals hop faster & wave flags when a kart zooms nearby!
    for (const sp of this.spectators) {
      let excited = false;
      for (let i = 0; i < karts.length; i++) {
        if (karts[i].mesh.position.distanceToSquared(sp.pos) < 900) {
          excited = true;
          break;
        }
      }
      const speed = excited ? 11.5 : 4.2;
      const amp = excited ? 0.95 : 0.28;
      sp.mesh.position.y = sp.baseY + Math.abs(Math.sin(elapsed * speed + sp.phase)) * amp;
      if (sp.flagPivot) {
        sp.flagPivot.rotation.z = Math.sin(elapsed * (excited ? 14 : 5) + sp.phase) * 0.55;
      }
    }
  }
}
