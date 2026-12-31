import * as THREE from 'three';
import { POWERUP_TYPES } from './racers.js';

export class PowerupManager {
  constructor(scene, track, textureLoader) {
    this.scene = scene;
    this.track = track;
    this.group = new THREE.Group();
    this.items = [];
    this.particles = [];

    const textures = {};
    for (const p of POWERUP_TYPES) {
      const tex = textureLoader.load(p.texture);
      tex.colorSpace = THREE.SRGBColorSpace;
      textures[p.id] = tex;
    }

    // Place Soda, Cake, and Chicken Nuggets in exciting spots around the entire loop
    // (including under the bridge, up on the bridge deck, castle curve, and goat meadow!)
    const placements = [
      { frac: 0.04, lat: -3.2, typeIdx: 0 }, // Soda right after start!
      { frac: 0.04, lat: 3.2, typeIdx: 2 },  // Nuggets right after start!
      { frac: 0.11, lat: 0.0, typeIdx: 1 },  // Cake right under/past the bridge!
      { frac: 0.19, lat: -3.8, typeIdx: 2 }, // Nuggets in Toadstool Woods
      { frac: 0.27, lat: 3.5, typeIdx: 0 },  // Soda at Castle Overlook
      { frac: 0.34, lat: -2.2, typeIdx: 1 }, // Cake by Fairy Pond
      { frac: 0.41, lat: 2.8, typeIdx: 2 },  // Nuggets climbing bridge ramp
      { frac: 0.49, lat: -3.0, typeIdx: 0 }, // Soda ON TOP of the Overpass Bridge!
      { frac: 0.49, lat: 3.0, typeIdx: 1 },  // Cake ON TOP of the Overpass Bridge!
      { frac: 0.58, lat: 0.0, typeIdx: 2 },  // Nuggets swooping off bridge
      { frac: 0.66, lat: -3.6, typeIdx: 0 }, // Soda before Angry Goat!
      { frac: 0.74, lat: 3.4, typeIdx: 1 },  // Cake after Angry Goat!
      { frac: 0.81, lat: -2.8, typeIdx: 2 }, // Nuggets by Animal Grandstand
      { frac: 0.89, lat: 2.4, typeIdx: 0 },  // Soda in final S-chicane
      { frac: 0.94, lat: -2.5, typeIdx: 1 }, // Cake sprint to finish!
    ];

    const ringGeo = new THREE.TorusGeometry(1.55, 0.16, 8, 22);
    const padGeo = new THREE.CircleGeometry(1.5, 18);

    placements.forEach((pl, idx) => {
      const def = POWERUP_TYPES[pl.typeIdx % POWERUP_TYPES.length];
      const s = this.track.wrapS(this.track.startS + pl.frac * this.track.totalLength);
      const basePos = this.track.worldFromTrack(s, pl.lat, 0.15);

      const holder = new THREE.Group();
      holder.position.copy(basePos);

      // Glowing fairytale sparkle ring on the road
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: def.ringColor })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.18;
      holder.add(ring);

      const pad = new THREE.Mesh(
        padGeo,
        new THREE.MeshBasicMaterial({ color: def.ringColor, transparent: true, opacity: 0.28 })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = 0.08;
      holder.add(pad);

      // Crisp floating cartoon power-up sprite (Soda / Cake / Chicken Nuggets!)
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures[def.id],
          transparent: true,
        })
      );
      sprite.position.set(0, 2.2, 0);
      sprite.scale.set(2.9, 2.9, 1);
      holder.add(sprite);

      this.group.add(holder);
      this.items.push({
        def,
        s,
        lateral: pl.lat,
        pos: basePos,
        holder,
        ring,
        sprite,
        active: true,
        respawnTimer: 0,
        phase: idx * 0.9,
      });
    });

    this.scene.add(this.group);
  }

  spawnSparkles(pos, colorHex) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const geo = new THREE.OctahedronGeometry(0.32, 0);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos).add(new THREE.Vector3(0, 1.8, 0));
      const ang = (i / 10) * Math.PI * 2;
      const spd = 6 + Math.random() * 6;
      this.group.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 5 + Math.random() * 6,
        vz: Math.sin(ang) * spd,
        life: 0.65,
      });
    }
  }

  reset() {
    for (const item of this.items) {
      item.active = true;
      item.respawnTimer = 0;
      item.holder.visible = true;
      item.holder.scale.setScalar(1);
    }
  }

  update(dt, elapsed, karts, onPlayerPickup, sound) {
    for (const item of this.items) {
      if (!item.active) {
        item.respawnTimer -= dt;
        if (item.respawnTimer <= 0) {
          item.active = true;
          item.holder.visible = true;
          item.holder.scale.setScalar(0.1);
        }
        continue;
      }

      // Smooth pop-in scale after respawn
      if (item.holder.scale.x < 1) {
        const sc = Math.min(1, item.holder.scale.x + dt * 4);
        item.holder.scale.setScalar(sc);
      }

      // Inviting bobbing & glowing ring spin
      item.sprite.position.y = 2.15 + Math.sin(elapsed * 4.2 + item.phase) * 0.42;
      item.ring.rotation.z = elapsed * 2.4 + item.phase;

      // Check 3D collision with all karts (so bridge & underpass never cross-trigger!)
      for (let i = 0; i < karts.length; i++) {
        const kart = karts[i];
        if (kart.knockState !== 'none') continue;
        if (Math.abs(kart.mesh.position.y - item.pos.y) > 3.2) continue;

        const dx = kart.mesh.position.x - item.pos.x;
        const dz = kart.mesh.position.z - item.pos.z;
        if (dx * dx + dz * dz < 3.6 * 3.6) {
          kart.applySpeedBoost(item.def.boostDuration, item.def.boostSpeedBonus);
          item.active = false;
          item.respawnTimer = 5.0;
          item.holder.visible = false;
          this.spawnSparkles(item.pos, item.def.ringColor);

          if (kart.isPlayer) {
            if (sound) sound.playPowerup(item.def.id);
            if (onPlayerPickup) onPlayerPickup(item.def);
          }
          break;
        }
      }
    }

    // Update burst sparkle particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 14 * dt;
      p.mesh.rotation.y += dt * 8;
      p.mesh.scale.setScalar(Math.max(0.01, p.life / 0.65));
    }
  }
}
