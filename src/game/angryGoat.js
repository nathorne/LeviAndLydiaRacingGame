import * as THREE from 'three';

function createAlertSpriteTexture(text, bgColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1b2240';
  ctx.beginPath();
  ctx.roundRect(14, 14, 228, 86, 36);
  ctx.fill();

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(22, 22, 212, 70, 28);
  ctx.fill();

  // Speech bubble pointer
  ctx.fillStyle = '#1b2240';
  ctx.beginPath();
  ctx.moveTo(110, 96);
  ctx.lineTo(146, 96);
  ctx.lineTo(128, 124);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1b2240';
  ctx.lineWidth = 7;
  ctx.font = '900 44px Luckiest Guy, Fredoka, Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText(text, 128, 59);
  ctx.fillText(text, 128, 59);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class AngryGoat {
  constructor(scene, track) {
    this.scene = scene;
    this.track = track;
    this.s = track.goatS;
    this.lateral = -11.2;
    this.chargeDir = 1; // +1 crosses left->right, -1 crosses right->left
    this.state = 'patrol'; // 'patrol' | 'telegraph' | 'charge' | 'cooldown'
    this.stateTimer = 0;

    this.group = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.group.add(this.bodyPivot);

    this.legs = [];
    this.steamPuffs = [];
    this.buildGoatMesh();

    this.scene.add(this.group);
    this.syncPosition(0);
  }

  buildGoatMesh() {
    const whiteFur = new THREE.MeshLambertMaterial({ color: 0xfff8ee });
    const brownPatch = new THREE.MeshLambertMaterial({ color: 0xa65f2e });
    const hornMat = new THREE.MeshLambertMaterial({ color: 0xd9b36c });
    const hoofMat = new THREE.MeshLambertMaterial({ color: 0x3b2c25 });
    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xff4d4d });
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const inkMat = new THREE.MeshBasicMaterial({ color: 0x1b2240 });

    // Oversized comical cartoon billy goat!
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.55, 2.75), whiteFur);
    body.position.set(0, 1.85, 0);
    body.castShadow = true;
    this.bodyPivot.add(body);

    // Brown spotted goat patches
    const patch1 = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.95, 1.15), brownPatch);
    patch1.position.set(0, 2.05, 0.45);
    this.bodyPivot.add(patch1);

    // Wagging stubby tail
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 6), whiteFur);
    tail.position.set(0, 2.55, -1.45);
    tail.rotation.x = -0.65;
    this.bodyPivot.add(tail);

    // Four trotting legs + dark hooves
    const legCoords = [
      [-0.6, 0.9, 0.92],
      [0.6, 0.9, 0.92],
      [-0.6, 0.9, -0.92],
      [0.6, 0.9, -0.92],
    ];
    for (const [lx, ly, lz] of legCoords) {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, ly + 0.5, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 1.1, 7), whiteFur);
      leg.position.y = -0.5;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.35, 7), hoofMat);
      hoof.position.y = -1.15;
      legPivot.add(leg, hoof);
      this.bodyPivot.add(legPivot);
      this.legs.push(legPivot);
    }

    // Angry Goat Head (facing +Z)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 2.75, 1.55);

    const head = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.25, 1.55), brownPatch);
    head.castShadow = true;
    this.headGroup.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.85, 0.85), whiteFur);
    snout.position.set(0, -0.18, 0.95);
    this.headGroup.add(snout);

    // Classic goat goatee beard
    const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 6), whiteFur);
    goatee.rotation.x = Math.PI;
    goatee.position.set(0, -0.82, 0.95);
    this.headGroup.add(goatee);

    // Big Curved Billy Goat Horns!
    for (const sx of [-0.48, 0.48]) {
      const horn1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.05, 8), hornMat);
      horn1.position.set(sx, 0.92, -0.12);
      horn1.rotation.z = sx * -0.45;
      horn1.rotation.x = -0.45;
      const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 7), hornMat);
      hornTip.position.set(sx * 1.45, 1.38, -0.52);
      hornTip.rotation.x = -1.2;
      hornTip.rotation.z = sx * -0.3;
      this.headGroup.add(horn1, hornTip);

      // Floppy ears
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.26, 0.32), brownPatch);
      ear.position.set(sx * 1.85, 0.35, -0.15);
      ear.rotation.z = sx * 0.4;
      this.headGroup.add(ear);

      // Angry eyes + furrowed slanted eyebrows + puffy red cheeks!
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 7), eyeWhiteMat);
      eyeW.position.set(sx * 0.75, 0.16, 0.78);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), inkMat);
      pupil.position.set(sx * 0.72, 0.16, 0.96);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.15, 0.16), inkMat);
      brow.position.set(sx * 0.72, 0.42, 0.9);
      brow.rotation.z = sx > 0 ? 0.48 : -0.48;
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.19, 7, 6), cheekMat);
      cheek.position.set(sx * 0.95, -0.12, 0.84);
      this.headGroup.add(eyeW, pupil, brow, cheek);
    }

    // Puffing cartoon anger steam clouds from nostrils!
    const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    for (const sx of [-0.55, 0.55]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 6), steamMat);
      puff.position.set(sx, -0.25, 1.55);
      this.headGroup.add(puff);
      this.steamPuffs.push({ mesh: puff, side: sx > 0 ? 1 : -1 });
    }

    this.bodyPivot.add(this.headGroup);

    // Floating cartoon "BAAAH!!" speech alert sprite
    this.baahSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createAlertSpriteTexture('BAAAH!!', '#ff3b3b'),
        transparent: true,
      })
    );
    this.baahSprite.position.set(0, 5.4, 0.5);
    this.baahSprite.scale.set(4.2, 2.1, 1);
    this.baahSprite.visible = false;
    this.group.add(this.baahSprite);

    this.group.scale.setScalar(1.22);
  }

  getWorldPosition() {
    return this.group.position;
  }

  syncPosition(elapsed) {
    const sample = this.track.sampleAtDistance(this.s);
    const pos = sample.pos.clone().addScaledVector(sample.right, this.lateral);
    this.group.position.set(pos.x, pos.y + 0.08, pos.z);

    // Face across the road in chargeDir!
    const lookTarget = pos.clone().addScaledVector(sample.right, this.chargeDir * 10);
    this.group.lookAt(lookTarget.x, pos.y + 0.08, lookTarget.z);

    // Animate nostrils steam puffs
    for (const sp of this.steamPuffs) {
      const cycle = (elapsed * 3.2 + (sp.side > 0 ? 0.4 : 0)) % 1;
      sp.mesh.position.x = sp.side * (0.35 + cycle * 1.15);
      sp.mesh.position.y = -0.25 + cycle * 0.45;
      sp.mesh.position.z = 1.45 + cycle * 0.3;
      const sc = this.state === 'charge' || this.state === 'telegraph' ? 1.35 : 0.75;
      sp.mesh.scale.setScalar((1 - cycle * 0.6) * sc);
    }
  }

  reset() {
    this.lateral = -11.2;
    this.chargeDir = 1;
    this.state = 'patrol';
    this.stateTimer = 0;
    this.baahSprite.visible = false;
    this.syncPosition(0);
  }

  update(dt, elapsed, karts, onGoatHit, sound) {
    this.stateTimer += dt;

    // Check if any racer is approaching the Angry Goat zone!
    let racerApproaching = false;
    for (let i = 0; i < karts.length; i++) {
      const k = karts[i];
      if (k.knockState !== 'none') continue;
      const distAhead = this.track.wrapS(this.s - k.s);
      if (distAhead < 68 || distAhead > this.track.totalLength - 14) {
        racerApproaching = true;
        break;
      }
    }

    if (this.state === 'patrol') {
      this.baahSprite.visible = false;
      // Grumpy impatient pawing at edge of road
      const edgeLat = this.chargeDir > 0 ? -10.8 : 10.8;
      this.lateral = THREE.MathUtils.lerp(this.lateral, edgeLat, dt * 4);
      this.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 5)) * 0.2;
      this.headGroup.rotation.x = Math.sin(elapsed * 4) * 0.14;
      this.legs.forEach((l, idx) => {
        l.rotation.x = Math.sin(elapsed * 6 + idx * Math.PI) * 0.25;
      });

      if (racerApproaching && this.stateTimer > 0.6) {
        this.state = 'telegraph';
        this.stateTimer = 0;
        this.baahSprite.visible = true;
      }
    } else if (this.state === 'telegraph') {
      // Lower horns, paw hooves furiously, flash "BAAAH!!"
      this.baahSprite.visible = true;
      this.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 22)) * 0.5;
      this.headGroup.rotation.x = 0.48;
      this.legs.forEach((l, idx) => {
        l.rotation.x = Math.sin(elapsed * 26 + idx * 1.6) * 0.7;
      });

      if (this.stateTimer >= 0.42) {
        this.state = 'charge';
        this.stateTimer = 0;
      }
    } else if (this.state === 'charge') {
      // FULL SPEED ANGRY GOAT CHARGE ACROSS THE ROAD!
      this.baahSprite.visible = true;
      const chargeSpeed = 24.5;
      this.lateral += this.chargeDir * chargeSpeed * dt;
      this.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 20)) * 0.55;
      this.headGroup.rotation.x = 0.52;
      this.legs.forEach((l, idx) => {
        l.rotation.x = Math.sin(elapsed * 24 + (idx % 2) * Math.PI) * 0.9;
      });

      if (Math.abs(this.lateral) >= 11.4) {
        this.lateral = Math.sign(this.lateral) * 11.4;
        this.chargeDir *= -1;
        this.state = 'cooldown';
        this.stateTimer = 0;
      }
    } else if (this.state === 'cooldown') {
      this.baahSprite.visible = this.stateTimer < 0.45;
      this.bodyPivot.position.y = 0;
      this.headGroup.rotation.x = 0.1;
      this.legs.forEach((l) => {
        l.rotation.x = THREE.MathUtils.lerp(l.rotation.x, 0, dt * 8);
      });
      if (this.stateTimer >= 1.15) {
        this.state = 'patrol';
        this.stateTimer = 0;
      }
    }

    this.syncPosition(elapsed);

    // Check collision with any kart — KNOCK THEM RIGHT OFF THE TRACK!
    const goatPos = this.group.position;
    for (let i = 0; i < karts.length; i++) {
      const kart = karts[i];
      if (kart.knockState !== 'none' || kart.invulnTimer > 0) continue;
      if (Math.abs(kart.mesh.position.y - goatPos.y) > 3.4) continue;

      const dx = kart.mesh.position.x - goatPos.x;
      const dz = kart.mesh.position.z - goatPos.z;
      const hitRadius = this.state === 'charge' ? 3.85 : 3.0;
      if (dx * dx + dz * dz < hitRadius * hitRadius) {
        const knocked = kart.knockOffTrack(this.chargeDir);
        if (knocked) {
          if (kart.isPlayer && sound) {
            sound.playGoatBleatAndBonk();
          }
          if (onGoatHit) onGoatHit(kart);
        }
      }
    }
  }
}
