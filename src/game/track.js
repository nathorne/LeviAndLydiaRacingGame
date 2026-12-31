import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

function createRoadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Warm fairytale storybook cobblestone-asphalt base
  ctx.fillStyle = '#4f5568';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cartoon paver blocks for speed perception
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    const offset = (row % 2) * 32;
    for (let col = -1; col < 9; col++) {
      const x = col * 64 + offset;
      const shade = ((row * 7 + col * 13) & 3) * 4;
      ctx.fillStyle = `rgb(${78 + shade}, ${84 + shade}, ${102 + shade})`;
      ctx.fillRect(x + 2, y + 2, 60, 28);
    }
  }

  // Bright crisp white outer edge lines
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(28, 0, 12, 512);
  ctx.fillRect(512 - 40, 0, 12, 512);

  // Classic Mario Kart red & white rumble curbs on both edges
  const curbBlocks = 8;
  const blockH = 512 / curbBlocks;
  for (let i = 0; i < curbBlocks; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ef3b3b' : '#fffdf5';
    ctx.fillRect(0, i * blockH, 28, blockH);
    ctx.fillRect(512 - 28, i * blockH, 28, blockH);
  }

  // Sunny yellow dashed center line
  ctx.fillStyle = '#ffd93d';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(249, i * 128 + 20, 14, 72);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createCheckeredTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const sq = 16;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#1b2240' : '#ffffff';
      ctx.fillRect(x * sq, y * sq, sq, sq);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class FairytaleTrack {
  constructor() {
    this.roadWidth = 17.5;
    this.halfWidth = this.roadWidth / 2;
    this.sampleCount = 640;

    // Closed figure-8 fairytale loop with twists, turns, and a true overpass bridge at (0, 11.2, 0)
    // crossing perpendicularly over the underpass straight at (0, 0, 0)!
    const controlPoints = [
      new THREE.Vector3(0, 0, 48),       // 0: Start/Finish straight heading -Z
      new THREE.Vector3(0, 0, 0),        // 1: UNDERPASS beneath the Fairytale Bridge!
      new THREE.Vector3(0, 0, -56),      // 2: Straight exiting underpass into Toadstool Woods
      new THREE.Vector3(34, 0.4, -108),  // 3: Sweeping right turn
      new THREE.Vector3(96, 1.4, -102),  // 4: Fairytale Castle overlook bend
      new THREE.Vector3(132, 2.2, -46),  // 5: Sparkling Fairy Pond S-curve
      new THREE.Vector3(106, 4.8, 12),   // 6: Climb up toward the Overpass Bridge
      new THREE.Vector3(56, 9.6, 4),     // 7: Bridge east approach ramp
      new THREE.Vector3(0, 11.2, 0),     // 8: OVERPASS BRIDGE DECK right above (0, 0, 0)!
      new THREE.Vector3(-56, 9.6, -4),   // 9: Bridge west descent ramp
      new THREE.Vector3(-104, 3.6, -16), // 10: Swooping downhill into Whispering Meadow
      new THREE.Vector3(-130, 0.4, 30),  // 11: Twisty Meadow Bend — Angry Goat Crossing!
      new THREE.Vector3(-108, 0, 88),    // 12: Cheering Animal Grandstand hairpin
      new THREE.Vector3(-52, 0, 108),    // 13: Final S-chicane
      new THREE.Vector3(-10, 0, 90),     // 14: Return curve onto Start/Finish straight
    ];

    this.curve = new THREE.CatmullRomCurve3(controlPoints, true, 'catmullrom', 0.45);
    this.totalLength = this.curve.getLength();

    this.frames = [];
    this.bridgeIndices = [];
    this.minX = Infinity;
    this.maxX = -Infinity;
    this.minZ = Infinity;
    this.maxZ = -Infinity;

    for (let i = 0; i < this.sampleCount; i++) {
      const u = i / this.sampleCount;
      const pos = this.curve.getPointAt(u);
      const tangent = this.curve.getTangentAt(u).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, UP).normalize();
      const normal = new THREE.Vector3().crossVectors(right, tangent).normalize();
      const isBridge = pos.y > 4.2;
      if (isBridge) this.bridgeIndices.push(i);

      this.minX = Math.min(this.minX, pos.x);
      this.maxX = Math.max(this.maxX, pos.x);
      this.minZ = Math.min(this.minZ, pos.z);
      this.maxZ = Math.max(this.maxZ, pos.z);

      this.frames.push({
        u,
        s: u * this.totalLength,
        pos,
        tangent,
        right,
        normal,
        isBridge,
        curvature: 0,
      });
    }

    // Compute approximate signed curvature for AI speed control & roadside signs
    for (let i = 0; i < this.sampleCount; i++) {
      const prev = this.frames[(i - 4 + this.sampleCount) % this.sampleCount];
      const next = this.frames[(i + 4) % this.sampleCount];
      const deltaT = new THREE.Vector3().subVectors(next.tangent, prev.tangent);
      this.frames[i].curvature = deltaT.dot(this.frames[i].right);
    }

    // Locate key landmarks by spline distance s
    this.startS = this.findClosestSGlobal(new THREE.Vector3(0, 0, 42));
    this.underpassS = this.findClosestSGlobal(new THREE.Vector3(0, 0, 0), false);
    this.bridgeS = this.findClosestSGlobal(new THREE.Vector3(0, 11.2, 0), true);
    this.goatS = this.findClosestSGlobal(new THREE.Vector3(-124, 0.4, 36), false);

    this.group = new THREE.Group();
    this.buildRoadMesh();
    this.buildBridgeArchitecture();
    this.buildStartFinishLine();
  }

  wrapS(s) {
    const len = this.totalLength;
    return ((s % len) + len) % len;
  }

  sampleAtDistance(s) {
    const wrapped = this.wrapS(s);
    const exactIdx = (wrapped / this.totalLength) * this.sampleCount;
    const i0 = Math.floor(exactIdx) % this.sampleCount;
    const i1 = (i0 + 1) % this.sampleCount;
    const frac = exactIdx - Math.floor(exactIdx);

    const f0 = this.frames[i0];
    const f1 = this.frames[i1];

    const pos = new THREE.Vector3().lerpVectors(f0.pos, f1.pos, frac);
    const tangent = new THREE.Vector3().lerpVectors(f0.tangent, f1.tangent, frac).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, UP).normalize();
    const normal = new THREE.Vector3().crossVectors(right, tangent).normalize();

    return {
      s: wrapped,
      pos,
      tangent,
      right,
      normal,
      y: pos.y,
      isBridge: pos.y > 4.2,
      curvature: f0.curvature * (1 - frac) + f1.curvature * frac,
    };
  }

  worldFromTrack(s, lateral = 0, heightOffset = 0) {
    const sample = this.sampleAtDistance(s);
    return sample.pos
      .clone()
      .addScaledVector(sample.right, lateral)
      .add(new THREE.Vector3(0, heightOffset, 0));
  }

  findClosestSGlobal(targetPos, preferBridge = null) {
    let bestDistSq = Infinity;
    let bestS = 0;
    for (let i = 0; i < this.sampleCount; i++) {
      const f = this.frames[i];
      if (preferBridge === true && !f.isBridge) continue;
      if (preferBridge === false && f.isBridge) continue;
      const dSq = f.pos.distanceToSquared(targetPos);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestS = f.s;
      }
    }
    return bestS;
  }

  // Check if an XZ point is near any part of the track (to keep trees/animals off the road)
  isNearRoad(x, z, clearance = 14) {
    const cSq = clearance * clearance;
    for (let i = 0; i < this.sampleCount; i += 3) {
      const p = this.frames[i].pos;
      const dx = p.x - x;
      const dz = p.z - z;
      if (dx * dx + dz * dz < cSq) return true;
    }
    return false;
  }

  buildRoadMesh() {
    const N = this.sampleCount;
    const hw = this.halfWidth;
    const deckThickness = 1.05;

    // Top road surface ribbon
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    // Underside & side edges for bridge/elevated sections
    const sidePos = [];
    const sideNorm = [];
    const sideIdx = [];

    const repeatFactor = this.totalLength / 18;

    for (let i = 0; i <= N; i++) {
      const f = this.frames[i % N];
      const v = (i / N) * repeatFactor;
      const liftY = 0.08;

      const leftPt = f.pos.clone().addScaledVector(f.right, -hw);
      const rightPt = f.pos.clone().addScaledVector(f.right, hw);

      positions.push(leftPt.x, leftPt.y + liftY, leftPt.z);
      positions.push(rightPt.x, rightPt.y + liftY, rightPt.z);
      normals.push(f.normal.x, f.normal.y, f.normal.z);
      normals.push(f.normal.x, f.normal.y, f.normal.z);
      uvs.push(0, v, 1, v);

      if (i < N) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }

      // Solid timber/stone deck thickness along road sides & bottom (great for ramps and bridge!)
      const lTop = leftPt.clone().add(new THREE.Vector3(0, liftY, 0));
      const rTop = rightPt.clone().add(new THREE.Vector3(0, liftY, 0));
      const lBot = leftPt.clone().add(new THREE.Vector3(0, Math.max(-0.5, -deckThickness), 0));
      const rBot = rightPt.clone().add(new THREE.Vector3(0, Math.max(-0.5, -deckThickness), 0));

      // 4 vertices per ring: lTop(0), lBot(1), rBot(2), rTop(3)
      sidePos.push(
        lTop.x, lTop.y, lTop.z,
        lBot.x, lBot.y, lBot.z,
        rBot.x, rBot.y, rBot.z,
        rTop.x, rTop.y, rTop.z
      );
      sideNorm.push(
        -f.right.x, 0, -f.right.z,
        0, -1, 0,
        0, -1, 0,
        f.right.x, 0, f.right.z
      );

      if (i < N) {
        const b = i * 4;
        const n = (i + 1) * 4;
        // Left side wall
        sideIdx.push(b, b + 1, n, b + 1, n + 1, n);
        // Bottom soffit (visible when driving UNDER the bridge!)
        sideIdx.push(b + 1, b + 2, n + 1, b + 2, n + 2, n + 1);
        // Right side wall
        sideIdx.push(b + 2, b + 3, n + 2, b + 3, n + 3, n + 2);
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    roadGeo.setIndex(indices);

    const roadMat = new THREE.MeshLambertMaterial({
      map: createRoadTexture(),
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    this.group.add(roadMesh);

    const deckGeo = new THREE.BufferGeometry();
    deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3));
    deckGeo.setAttribute('normal', new THREE.Float32BufferAttribute(sideNorm, 3));
    deckGeo.setIndex(sideIdx);
    deckGeo.computeVertexNormals();

    const deckMat = new THREE.MeshLambertMaterial({ color: 0xb68a5c });
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    this.group.add(deckMesh);
  }

  buildBridgeArchitecture() {
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0xd9d2c5 });
    const stoneTrimMat = new THREE.MeshLambertMaterial({ color: 0xb8ae9c });
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x8f562e });
    const railMat = new THREE.MeshLambertMaterial({ color: 0xc27b42 });
    const flagColors = [0xff4f87, 0xffd43b, 0x38c9ff, 0x5ce65c, 0x9b5de5];

    // Wooden fence railings & fluttering pennants along the entire elevated bridge & ramps
    const bridgeGroup = new THREE.Group();
    const postGeo = new THREE.BoxGeometry(0.65, 2.2, 0.65);
    const flagGeo = new THREE.ConeGeometry(0.55, 1.35, 3);

    const elevatedIndices = [];
    for (let i = 0; i < this.sampleCount; i++) {
      if (this.frames[i].pos.y > 2.4) elevatedIndices.push(i);
    }

    // Add posts every 5 samples along elevated bridge/ramps
    for (let k = 0; k < elevatedIndices.length; k += 5) {
      const idx = elevatedIndices[k];
      const f = this.frames[idx];
      const nextF = this.frames[(idx + 5) % this.sampleCount];

      for (const side of [-1, 1]) {
        const edgeOffset = side * (this.halfWidth + 0.4);
        const postPos = f.pos.clone().addScaledVector(f.right, edgeOffset);

        const post = new THREE.Mesh(postGeo, woodMat);
        post.position.set(postPos.x, postPos.y + 1.0, postPos.z);
        post.castShadow = true;
        bridgeGroup.add(post);

        // Add colorful fairytale pennant on every other post on the high bridge
        if (f.pos.y > 6.5 && k % 10 === 0) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), woodMat);
          pole.position.set(postPos.x, postPos.y + 2.8, postPos.z);
          bridgeGroup.add(pole);

          const pennant = new THREE.Mesh(
            flagGeo,
            new THREE.MeshLambertMaterial({ color: flagColors[(k + (side > 0 ? 1 : 0)) % flagColors.length] })
          );
          pennant.rotation.z = -Math.PI / 2;
          pennant.position.set(postPos.x + 0.65, postPos.y + 4.0, postPos.z);
          bridgeGroup.add(pennant);
        }

        // Connect top & mid wooden rail beams to the next post
        if (nextF.pos.y > 2.4) {
          const nextPos = nextF.pos.clone().addScaledVector(nextF.right, edgeOffset);
          const dist = postPos.distanceTo(nextPos);
          const mid = new THREE.Vector3().addVectors(postPos, nextPos).multiplyScalar(0.5);

          for (const h of [0.85, 1.65]) {
            const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, dist + 0.35), railMat);
            beam.position.set(mid.x, mid.y + h, mid.z);
            beam.lookAt(nextPos.x, nextPos.y + h, nextPos.z);
            bridgeGroup.add(beam);
          }
        }
      }

      // Stone support pillars on ramp approaches (keep wide clear opening over the underpass at x in [-16, 16]!)
      if (f.pos.y > 3.0 && Math.abs(f.pos.x) > 15 && k % 15 === 0) {
        for (const side of [-1, 1]) {
          const pPos = f.pos.clone().addScaledVector(f.right, side * (this.halfWidth - 1.6));
          const pillarH = pPos.y;
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.6, pillarH, 2.6), stoneMat);
          pillar.position.set(pPos.x, pillarH / 2 - 0.3, pPos.z);
          pillar.castShadow = true;
          pillar.receiveShadow = true;
          bridgeGroup.add(pillar);
        }
      }
    }

    // Grand Fairytale Stone Archway framing the underpass at (0, 0, 0)!
    // Underpass road runs along x=0, width 17.5 (x in [-8.75, 8.75]), so stone piers sit safely at x = ±14.2
    const pierGeo = new THREE.BoxGeometry(4.4, 11.4, 19.5);
    const capGeo = new THREE.BoxGeometry(5.2, 1.2, 20.5);
    for (const sx of [-14.5, 14.5]) {
      const pier = new THREE.Mesh(pierGeo, stoneMat);
      pier.position.set(sx, 5.4, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      bridgeGroup.add(pier);

      const cap = new THREE.Mesh(capGeo, stoneTrimMat);
      cap.position.set(sx, 10.6, 0);
      bridgeGroup.add(cap);
    }

    // Decorative curved stone arch ribs underneath both sides of the bridge span
    const archGeo = new THREE.TorusGeometry(13.2, 1.15, 8, 22, Math.PI);
    for (const sz of [-8.2, 8.2]) {
      const arch = new THREE.Mesh(archGeo, stoneTrimMat);
      arch.position.set(0, -1.6, sz);
      arch.scale.set(1.05, 0.88, 1);
      bridgeGroup.add(arch);
    }

    // Bright fairytale bridge sign hanging on the underpass face ("BRIDGE!" vibe via colorful shield crest)
    const crest = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.5, 0),
      new THREE.MeshLambertMaterial({ color: 0xffd43b })
    );
    crest.scale.set(1.2, 1.2, 0.35);
    crest.position.set(0, 10.1, 9.2);
    bridgeGroup.add(crest);

    this.group.add(bridgeGroup);
  }

  buildStartFinishLine() {
    const startSample = this.sampleAtDistance(this.startS);
    const finishGroup = new THREE.Group();
    finishGroup.position.copy(startSample.pos);

    // Align finish group so local -Z faces forward along track tangent
    const lookTarget = startSample.pos.clone().add(startSample.tangent);
    finishGroup.lookAt(lookTarget);

    // Painted checkered finish strip on road
    const stripGeo = new THREE.PlaneGeometry(this.roadWidth - 1.2, 4.2);
    const stripMat = new THREE.MeshLambertMaterial({ map: createCheckeredTexture() });
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.y = 0.14;
    finishGroup.add(strip);

    // Two colorful storybook candy-striped towers flanking the road
    const pillarMat = new THREE.MeshLambertMaterial({ color: 0xff4f87 });
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xffd43b });
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xfffdf5 });

    for (const side of [-1, 1]) {
      const px = side * (this.halfWidth + 1.6);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 1.5, 12), whiteMat);
      base.position.set(px, 0.75, 0);
      finishGroup.add(base);

      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 10.2, 12), pillarMat);
      tower.position.set(px, 6.0, 0);
      tower.castShadow = true;
      finishGroup.add(tower);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.2, 12), goldMat);
      spire.position.set(px, 12.6, 0);
      finishGroup.add(spire);
    }

    // Checkered Overhead Banner
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(this.roadWidth + 4.4, 2.5, 1.2),
      new THREE.MeshLambertMaterial({ map: createCheckeredTexture() })
    );
    banner.position.set(0, 10.0, 0);
    banner.castShadow = true;
    finishGroup.add(banner);

    // Glowing rainbow star crown on top of the start arch
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.7, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe44d })
    );
    star.position.set(0, 12.4, 0);
    finishGroup.add(star);

    this.group.add(finishGroup);
  }
}
