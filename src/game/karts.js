import * as THREE from 'three';
import { getCachedImage, preloadAllAssets } from './assetCache.js';

function createCircularBadgeTexture(racerId, borderColor, labelText = '') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = labelText ? 304 : 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = (img) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Optional name pill above medallion
    if (labelText) {
      ctx.fillStyle = '#1b2240';
      ctx.beginPath();
      ctx.roundRect(28, 4, 200, 44, 22);
      ctx.fill();
      ctx.fillStyle = '#fffdf5';
      ctx.beginPath();
      ctx.roundRect(33, 9, 190, 34, 17);
      ctx.fill();
      ctx.fillStyle = '#1b2240';
      ctx.font = '900 24px Fredoka, Arial Black, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText.toUpperCase(), 128, 27);
    }

    const cy = labelText ? 176 : 128;
    const r = 112;

    // Outer cartoon ink ring
    ctx.fillStyle = '#1b2240';
    ctx.beginPath();
    ctx.arc(128, cy, r + 10, 0, Math.PI * 2);
    ctx.fill();

    // Racer color border ring
    ctx.fillStyle = borderColor;
    ctx.beginPath();
    ctx.arc(128, cy, r + 3, 0, Math.PI * 2);
    ctx.fill();

    // Clipped portrait
    ctx.save();
    ctx.beginPath();
    ctx.arc(128, cy, r - 6, 0, Math.PI * 2);
    ctx.clip();
    if (img) {
      ctx.drawImage(img, 128 - r + 6, cy - r + 6, (r - 6) * 2, (r - 6) * 2);
    } else {
      ctx.fillStyle = borderColor;
      ctx.fillRect(0, 0, 256, 304);
    }
    ctx.restore();

    tex.needsUpdate = true;
  };

  const cached = getCachedImage(racerId);
  draw(cached);
  if (!cached) {
    preloadAllAssets().then(() => {
      const loaded = getCachedImage(racerId);
      if (loaded) draw(loaded);
    });
  }

  return tex;
}

function buildKartVisual(racer, isPlayer) {
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);

  const primaryMat = new THREE.MeshLambertMaterial({ color: racer.kartPrimary });
  const accentMat = new THREE.MeshLambertMaterial({ color: racer.kartAccent });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x222738 });
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0xd9e2ec });
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x1d202b });
  const rimMat = new THREE.MeshLambertMaterial({ color: 0xffe45e });

  // Soft ground contact shadow blob
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.75, 16),
    new THREE.MeshBasicMaterial({ color: 0x11172a, transparent: true, opacity: 0.3 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;
  root.add(shadow);

  // Kart chassis base
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 3.3), primaryMat);
  chassis.position.set(0, 0.68, 0);
  chassis.castShadow = true;
  bodyTilt.add(chassis);

  // Rounded sporty nose cone (facing +Z in local kart coordinates, we orient +Z along forward tangent!)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.56, 1.15), accentMat);
  nose.position.set(0, 0.64, 1.85);
  nose.castShadow = true;
  bodyTilt.add(nose);

  const bumperFront = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.25, 10), darkMat);
  bumperFront.rotation.z = Math.PI / 2;
  bumperFront.position.set(0, 0.45, 2.45);
  bodyTilt.add(bumperFront);

  // Racing side pods
  for (const sx of [-1.15, 1.15]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 1.85), accentMat);
    pod.position.set(sx, 0.64, -0.05);
    bodyTilt.add(pod);
  }

  // Rear engine block + chunky spoiler
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.05, 0.42), darkMat);
  seatBack.position.set(0, 1.25, -0.88);
  bodyTilt.add(seatBack);

  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.58), accentMat);
  spoiler.position.set(0, 1.62, -1.55);
  bodyTilt.add(spoiler);
  for (const sx of [-0.85, 0.85]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.22), darkMat);
    strut.position.set(sx, 1.25, -1.52);
    bodyTilt.add(strut);
  }

  // Dual exhaust pipes + animated turbo flame cones!
  const flames = [];
  for (const sx of [-0.52, 0.52]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.85, 8), chromeMat);
    pipe.rotation.x = Math.PI / 2 - 0.18;
    pipe.position.set(sx, 0.88, -1.85);
    bodyTilt.add(pipe);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 1.55, 8),
      new THREE.MeshBasicMaterial({ color: 0xff9f1c, transparent: true, opacity: 0.92 })
    );
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(sx, 0.84, -2.85);
    flame.visible = false;
    bodyTilt.add(flame);
    flames.push(flame);
  }

  // Four oversized cartoon wheels (front wheels steer!)
  const wheelMeshes = [];
  const frontWheelPivots = [];
  const wheelPositions = [
    [-1.25, 0.52, 1.25, true],
    [1.25, 0.52, 1.25, true],
    [-1.32, 0.58, -1.12, false],
    [1.32, 0.58, -1.12, false],
  ];

  for (const [wx, wy, wz, isFront] of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wy, wz);
    const radius = isFront ? 0.5 : 0.58;
    const width = isFront ? 0.44 : 0.54;

    const wheelGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 12), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, width + 0.04, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(tire, rim);

    pivot.add(wheelGroup);
    bodyTilt.add(pivot);
    wheelMeshes.push(wheelGroup);
    if (isFront) frontWheelPivots.push(pivot);
  }

  // Steering wheel
  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 6, 12), darkMat);
  steering.position.set(0, 1.35, 0.82);
  steering.rotation.x = 0.55;
  bodyTilt.add(steering);

  // Stylized 3D Cartoon Family Driver sitting inside the kart!
  const driverGroup = new THREE.Group();
  driverGroup.position.set(0, 1.05, -0.05);

  const skinMat = new THREE.MeshLambertMaterial({ color: racer.skinColor });
  const shirtMat = new THREE.MeshLambertMaterial({ color: racer.shirtColor });
  const stripeMat = new THREE.MeshLambertMaterial({ color: racer.stripeColor });
  const hairMat = new THREE.MeshLambertMaterial({ color: racer.hairColor });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b2240 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.92, 10), shirtMat);
  torso.position.y = 0.45;
  driverGroup.add(torso);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.94), stripeMat);
  stripe.position.y = 0.52;
  driverGroup.add(stripe);

  // Driver arms reaching to steering wheel
  for (const sx of [-0.52, 0.52]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.55, 4, 6), shirtMat);
    arm.position.set(sx * 0.85, 0.52, 0.38);
    arm.rotation.x = Math.PI / 2.3;
    arm.rotation.z = sx * -0.25;
    driverGroup.add(arm);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.28, 0.02);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), skinMat);
  head.castShadow = true;
  headPivot.add(head);

  // Eyes (visible from front/side)
  for (const sx of [-0.19, 0.19]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), eyeMat);
    eye.position.set(sx, 0.06, 0.52);
    headPivot.add(eye);
  }

  // Signature Hair
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairTop.position.set(0, 0.06, -0.05);
  hairTop.rotation.x = -0.22;
  headPivot.add(hairTop);

  if (racer.longHair) {
    // Flowing wavy/curly back & side hair (Lydia & Mom)
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), hairMat);
    hairBack.scale.set(1.12, 1.25, 0.72);
    hairBack.position.set(0, -0.28, -0.35);
    headPivot.add(hairBack);

    for (const sx of [-0.46, 0.46]) {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 5, 6), hairMat);
      sideLock.position.set(sx, -0.22, -0.08);
      headPivot.add(sideLock);
    }
  } else {
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.54, 10, 8), hairMat);
    hairBack.position.set(0, 0.05, -0.18);
    headPivot.add(hairBack);
  }

  // Lydia's cute pastel star hair clips!
  if (racer.starClips) {
    const clipColors = [0xff85c0, 0xffe066, 0x80d8ff];
    clipColors.forEach((col, i) => {
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.13, 0),
        new THREE.MeshBasicMaterial({ color: col })
      );
      star.position.set(0.32 + i * 0.1, 0.45 - i * 0.12, 0.25 - i * 0.08);
      headPivot.add(star);
    });
  }

  // Levi & Dad's black rectangular glasses!
  if (racer.hasGlasses) {
    const frameMat = new THREE.MeshBasicMaterial({ color: 0x1b2240 });
    for (const sx of [-0.21, 0.21]) {
      const lens = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 5, 8), frameMat);
      lens.position.set(sx, 0.06, 0.55);
      headPivot.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), frameMat);
    bridge.position.set(0, 0.08, 0.56);
    headPivot.add(bridge);
  }

  // Dad's reddish-brown beard!
  if (racer.hasBeard) {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
      new THREE.MeshLambertMaterial({ color: 0x8c4420 })
    );
    beard.position.set(0, -0.08, 0.14);
    headPivot.add(beard);
  }

  driverGroup.add(headPivot);
  bodyTilt.add(driverGroup);

  // Rear Portrait Medallion Emblem on the spoiler back (so you see your cartoon face emblem!)
  const emblemTex = createCircularBadgeTexture(racer.id, racer.kartBadgeBg);
  const emblem = new THREE.Mesh(
    new THREE.CircleGeometry(0.58, 20),
    new THREE.MeshBasicMaterial({ map: emblemTex, transparent: true })
  );
  emblem.rotation.y = Math.PI;
  emblem.position.set(0, 1.32, -1.65);
  bodyTilt.add(emblem);

  // Floating overhead portrait + name sprite for rival karts (sleek & non-obstructing!)
  let overheadTag = null;
  if (!isPlayer) {
    const tagTex = createCircularBadgeTexture(racer.id, racer.kartBadgeBg, racer.name);
    overheadTag = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: true })
    );
    overheadTag.position.set(0, 3.55, 0);
    overheadTag.scale.set(1.42, 1.68, 1);
    root.add(overheadTag);
  }

  // Dizzy stars ring (shown when knocked off track by the Angry Goat!)
  const dizzyGroup = new THREE.Group();
  dizzyGroup.position.set(0, 3.3, 0);
  dizzyGroup.visible = false;
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe44d });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), starMat);
    star.position.set(Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15);
    dizzyGroup.add(star);
  }
  root.add(dizzyGroup);

  // Friendly Fairytale Rescue Cloud (lifts kart back onto track after goat knock-off!)
  const rescueCloud = new THREE.Group();
  rescueCloud.position.set(0, 3.9, 0);
  rescueCloud.visible = false;
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.68, 8, 7), cloudMat);
    puff.position.set((i - 1.5) * 0.55, (i % 2) * 0.22, 0);
    rescueCloud.add(puff);
  }
  root.add(rescueCloud);

  return {
    root,
    bodyTilt,
    headPivot,
    wheelMeshes,
    frontWheelPivots,
    flames,
    dizzyGroup,
    rescueCloud,
    overheadTag,
  };
}

export class Kart {
  constructor(racer, isPlayer, track, gridIndex) {
    this.racer = racer;
    this.isPlayer = isPlayer;
    this.track = track;

    this.visual = buildKartVisual(racer, isPlayer);
    this.mesh = this.visual.root;

    // Starting grid position staggered cleanly behind the Start/Finish archway
    const row = Math.floor(gridIndex / 2);
    const col = gridIndex % 2 === 0 ? -1 : 1;
    this.startGridOffset = -9 - row * 7.5;
    this.totalDistance = this.startGridOffset;
    this.s = this.track.wrapS(this.track.startS + this.totalDistance);
    this.lateral = col * 3.4;
    this.headingOffset = 0;

    this.speed = 0;
    this.baseMaxSpeed = 42;
    this.steerAngle = 0;

    // Power-up boost state
    this.boostTimer = 0;
    this.boostMaxDuration = 1;
    this.boostBonus = 0;

    // Hop & Drift state
    this.hopY = 0;
    this.hopVy = 0;
    this.driftCharge = 0;
    this.wasHopHeld = false;

    // Angry Goat knock-off & rescue state
    this.knockState = 'none'; // 'none' | 'flying' | 'rescuing'
    this.knockTimer = 0;
    this.knockStartLat = 0;
    this.knockTargetLat = 0;
    this.knockY = 0;
    this.invulnTimer = 0;

    // Race progress
    this.lap = 1;
    this.finished = false;
    this.finishTime = 0;
    this.aiPreferredLane = col * (2.0 + (gridIndex % 3) * 1.4);
    this.aiLaneTimer = 1 + gridIndex * 0.7;

    this.syncWorldTransform(0, 0);
  }

  applySpeedBoost(duration, speedBonus) {
    this.boostTimer = Math.max(this.boostTimer, duration);
    this.boostMaxDuration = Math.max(this.boostMaxDuration, duration);
    this.boostBonus = Math.max(this.boostBonus, speedBonus);
    this.speed = Math.max(this.speed, this.baseMaxSpeed + speedBonus * 0.65);
  }

  knockOffTrack(pushDir) {
    if (this.knockState !== 'none' || this.invulnTimer > 0) return false;
    const dir = pushDir >= 0 ? 1 : -1;
    this.knockState = 'flying';
    this.knockTimer = 0;
    this.knockStartLat = this.lateral;
    this.knockTargetLat = dir * (this.track.halfWidth + 9.5);
    this.speed = Math.min(this.speed, 10);
    this.boostTimer = 0;
    this.visual.dizzyGroup.visible = true;
    return true;
  }

  update(dt, elapsed, controls, raceActive, totalLaps, playerProgress, powerups, goat, sound) {
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    // Handle Angry Goat knock-off arc & fairy rescue cloud!
    if (this.knockState !== 'none') {
      this.knockTimer += dt;
      if (this.knockState === 'flying') {
        const flyDur = 1.25;
        const p = Math.min(1, this.knockTimer / flyDur);
        this.lateral = THREE.MathUtils.lerp(this.knockStartLat, this.knockTargetLat, p);
        this.knockY = Math.sin(p * Math.PI) * 8.5;
        this.totalDistance += 4.5 * dt * (1 - p);
        this.s = this.track.wrapS(this.track.startS + this.totalDistance);
        this.visual.bodyTilt.rotation.y = p * Math.PI * 4;
        this.visual.bodyTilt.rotation.z = Math.sin(p * Math.PI * 2) * 0.45;
        this.visual.dizzyGroup.rotation.y += dt * 7;

        if (p >= 1) {
          this.knockState = 'rescuing';
          this.knockTimer = 0;
          this.visual.rescueCloud.visible = true;
          if (this.isPlayer && sound) sound.playRescueChime();
        }
      } else if (this.knockState === 'rescuing') {
        const resDur = 0.95;
        const p = Math.min(1, this.knockTimer / resDur);
        this.lateral = THREE.MathUtils.lerp(this.knockTargetLat, 0, p);
        this.knockY = Math.sin(p * Math.PI) * 5.2;
        this.visual.bodyTilt.rotation.y = THREE.MathUtils.lerp(this.visual.bodyTilt.rotation.y, 0, dt * 8);
        this.visual.bodyTilt.rotation.z = THREE.MathUtils.lerp(this.visual.bodyTilt.rotation.z, 0, dt * 8);
        this.visual.dizzyGroup.rotation.y += dt * 5;

        if (p >= 1) {
          this.knockState = 'none';
          this.knockY = 0;
          this.headingOffset = 0;
          this.speed = 16;
          this.invulnTimer = 2.6;
          this.visual.bodyTilt.rotation.set(0, 0, 0);
          this.visual.dizzyGroup.visible = false;
          this.visual.rescueCloud.visible = false;
        }
      }
      this.syncWorldTransform(dt, elapsed);
      return;
    }

    // Idle on starting grid before GO
    if (!raceActive) {
      this.speed = 0;
      this.syncWorldTransform(dt, elapsed);
      return;
    }

    // Tick boost timer
    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - dt);
      if (this.boostTimer === 0) this.boostBonus = 0;
    }

    const sample = this.track.sampleAtDistance(this.s);
    const onOffRoad = !sample.isBridge && Math.abs(this.lateral) > this.track.halfWidth + 0.35;

    let throttle = 0;
    let steerInput = 0;
    let hopHeld = false;

    if (this.isPlayer && !this.finished) {
      throttle = controls.gas ? 1 : controls.brake ? -0.55 : 0;
      steerInput = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
      hopHeld = controls.hop;

      // Hop & Drift Mini-Boost!
      if (hopHeld && !this.wasHopHeld && this.hopY <= 0.01) {
        this.hopVy = 7.6;
        if (sound) sound.playHop();
      }
      if (hopHeld && Math.abs(steerInput) > 0 && this.speed > 20) {
        this.driftCharge = Math.min(1.1, this.driftCharge + dt);
      } else if (!hopHeld && this.wasHopHeld && this.driftCharge > 0.55) {
        this.applySpeedBoost(1.0, 13);
        if (sound) sound.playMiniBoost();
        this.driftCharge = 0;
      } else if (!hopHeld) {
        this.driftCharge = 0;
      }
      this.wasHopHeld = hopHeld;
    } else {
      // Friendly Mario Kart AI steering & rubber-banding!
      throttle = 1;
      this.aiLaneTimer -= dt;
      if (this.aiLaneTimer <= 0) {
        this.aiLaneTimer = 1.8 + Math.random() * 2.2;
        this.aiPreferredLane = (Math.random() - 0.5) * 11.2;
      }

      let targetLane = this.aiPreferredLane;

      // Steer toward an available power-up just ahead!
      for (let i = 0; i < powerups.items.length; i++) {
        const p = powerups.items[i];
        if (!p.active) continue;
        const ahead = this.track.wrapS(p.s - this.s);
        if (ahead > 4 && ahead < 46) {
          targetLane = p.lateral;
          break;
        }
      }

      // Try (imperfectly!) to dodge the Angry Goat
      const goatAhead = this.track.wrapS(this.track.goatS - this.s);
      if (goat && goatAhead > 2 && goatAhead < 38) {
        targetLane = goat.lateral > 0 ? -5.8 : 5.8;
      }

      const laneErr = targetLane - this.lateral;
      steerInput = THREE.MathUtils.clamp(laneErr * 0.22 - this.headingOffset * 1.4, -1, 1);
    }

    // Compute target top speed
    let maxSpd = this.baseMaxSpeed;
    if (!this.isPlayer) {
      // Gentle rubber-banding keeps family races exciting and fair!
      const gap = playerProgress - this.totalDistance;
      const rubberBand = THREE.MathUtils.clamp(gap * 0.045, -4.5, 5.2);
      const curveSlow = Math.abs(sample.curvature) * 12;
      maxSpd = this.baseMaxSpeed * this.racer.aiSkill + rubberBand - curveSlow;
    }
    if (this.finished) {
      maxSpd = 28;
    }
    if (this.boostTimer > 0) {
      maxSpd += this.boostBonus;
    } else if (onOffRoad) {
      maxSpd *= 0.62;
    }

    // Accelerate / Brake / Coast
    const accel = this.boostTimer > 0 ? 48 : 26;
    if (throttle > 0) {
      if (this.speed < maxSpd) {
        this.speed = Math.min(maxSpd, this.speed + accel * throttle * dt);
      } else {
        this.speed = THREE.MathUtils.lerp(this.speed, maxSpd, dt * 2.8);
      }
    } else if (throttle < 0) {
      this.speed = Math.max(-10, this.speed + 36 * throttle * dt);
    } else {
      this.speed = THREE.MathUtils.lerp(this.speed, 0, dt * 1.6);
    }

    // Steering & heading relative to track spline
    const speedFactor = THREE.MathUtils.clamp(Math.abs(this.speed) / 14, 0.25, 1.0);
    const driftBonus = hopHeld && this.isPlayer ? 1.25 : 1.0;
    const targetHeading = steerInput * 0.56 * driftBonus;
    this.headingOffset = THREE.MathUtils.lerp(this.headingOffset, targetHeading, dt * 6.5 * speedFactor);
    this.steerAngle = THREE.MathUtils.lerp(this.steerAngle, steerInput, dt * 10);

    // Advance along spline & lateral axis
    const forwardStep = this.speed * Math.cos(this.headingOffset) * dt;
    const lateralStep = this.speed * Math.sin(this.headingOffset) * dt;

    this.totalDistance += forwardStep;
    this.s = this.track.wrapS(this.track.startS + this.totalDistance);
    this.lateral += lateralStep;

    // Gentle auto-straighten toward curve direction so driving feels super intuitive
    this.headingOffset *= Math.max(0, 1 - dt * 1.5);

    // Bridge guardrail bounce, Tunnel wall guide, vs Meadow outer grass limit
    const updatedSample = this.track.sampleAtDistance(this.s);
    if (updatedSample.isBridge) {
      const railLimit = this.track.halfWidth - 1.25;
      if (this.lateral > railLimit) {
        this.lateral = railLimit;
        this.headingOffset = Math.min(0, this.headingOffset);
      } else if (this.lateral < -railLimit) {
        this.lateral = -railLimit;
        this.headingOffset = Math.max(0, this.headingOffset);
      }
    } else if (updatedSample.isTunnel) {
      const wallLimit = this.track.halfWidth + 1.2;
      if (this.lateral > wallLimit) {
        this.lateral = wallLimit;
        this.headingOffset = Math.min(0, this.headingOffset);
      } else if (this.lateral < -wallLimit) {
        this.lateral = -wallLimit;
        this.headingOffset = Math.max(0, this.headingOffset);
      }
    } else {
      const grassLimit = this.track.halfWidth + 7.5;
      if (this.lateral > grassLimit) {
        this.lateral = grassLimit;
        this.headingOffset = Math.min(0, this.headingOffset);
      } else if (this.lateral < -grassLimit) {
        this.lateral = -grassLimit;
        this.headingOffset = Math.max(0, this.headingOffset);
      }
    }

    // Hop vertical arc
    if (this.hopY > 0 || this.hopVy !== 0) {
      this.hopY += this.hopVy * dt;
      this.hopVy -= 26 * dt;
      if (this.hopY <= 0) {
        this.hopY = 0;
        this.hopVy = 0;
      }
    }

    // Lap counting (Start/Finish line is at totalDistance = 0, totalLength, 2*totalLength...)
    if (!this.finished && this.totalDistance >= 0) {
      const completedLaps = Math.floor(this.totalDistance / this.track.totalLength);
      const newLap = completedLaps + 1;
      if (newLap > this.lap) {
        if (completedLaps >= totalLaps) {
          this.finished = true;
          this.lap = totalLaps;
        } else {
          this.lap = newLap;
          if (this.isPlayer && sound) {
            sound.playLapFanfare(this.lap === totalLaps);
          }
        }
      }
    }

    this.syncWorldTransform(dt, elapsed);
  }

  syncWorldTransform(dt, elapsed) {
    const sample = this.track.sampleAtDistance(this.s);
    const worldPos = sample.pos.clone().addScaledVector(sample.right, this.lateral);
    worldPos.y += 0.1 + this.hopY + this.knockY;
    this.mesh.position.copy(worldPos);

    // Orient kart along track tangent + headingOffset
    const forward = sample.tangent
      .clone()
      .multiplyScalar(Math.cos(this.headingOffset))
      .addScaledVector(sample.right, Math.sin(this.headingOffset))
      .normalize();

    const target = worldPos.clone().add(forward);
    this.mesh.lookAt(target);

    // Visual polish: lean into turns, spin wheels, bounce on off-road, show boost flames!
    if (this.knockState === 'none') {
      const bounce = Math.sin(elapsed * 22) * (Math.abs(this.speed) > 4 ? 0.045 : 0.01);
      this.visual.bodyTilt.position.y = bounce;
      this.visual.bodyTilt.rotation.z = THREE.MathUtils.lerp(
        this.visual.bodyTilt.rotation.z,
        -this.steerAngle * 0.14,
        dt * 10
      );
      this.visual.bodyTilt.rotation.y = THREE.MathUtils.lerp(
        this.visual.bodyTilt.rotation.y,
        this.driftCharge > 0.1 ? -this.steerAngle * 0.25 : 0,
        dt * 10
      );
    }

    // Turn driver head & front wheels toward steering direction!
    this.visual.headPivot.rotation.y = -this.steerAngle * 0.42;
    for (const pivot of this.visual.frontWheelPivots) {
      pivot.rotation.y = -this.steerAngle * 0.45;
    }
    for (const w of this.visual.wheelMeshes) {
      w.rotation.x += this.speed * dt * 1.4;
    }

    // Invulnerability flash after fairy cloud rescue
    if (this.invulnTimer > 0) {
      this.visual.bodyTilt.visible = Math.floor(elapsed * 14) % 2 === 0;
    } else {
      this.visual.bodyTilt.visible = true;
    }

    // Turbo boost exhaust flames!
    const boosting = this.boostTimer > 0;
    for (const f of this.visual.flames) {
      f.visible = boosting;
      if (boosting) {
        const flicker = 0.85 + Math.sin(elapsed * 45) * 0.3;
        f.scale.set(1, flicker, 1);
      }
    }
  }
}

export function resolveKartCollisions(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      if (a.knockState !== 'none' || b.knockState !== 'none') continue;

      // Crucial 3D height check so bridge karts NEVER bump underpass karts!
      if (Math.abs(a.mesh.position.y - b.mesh.position.y) > 2.6) continue;

      const dist = a.mesh.position.distanceTo(b.mesh.position);
      if (dist < 2.9 && dist > 0.01) {
        const pushLat = a.lateral >= b.lateral ? 1 : -1;
        const overlap = (2.9 - dist) * 0.52;
        a.lateral += pushLat * overlap;
        b.lateral -= pushLat * overlap;
      }
    }
  }
}
