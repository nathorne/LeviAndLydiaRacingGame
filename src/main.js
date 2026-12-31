import * as THREE from 'three';
import { RACERS } from './game/racers.js';
import { preloadAllAssets, getCachedSrc } from './game/assetCache.js';
import { SoundEngine } from './game/audio.js';
import { FairytaleTrack } from './game/track.js';
import { FairytaleWorld } from './game/world.js';
import { Kart, resolveKartCollisions } from './game/karts.js';
import { PowerupManager } from './game/powerups.js';
import { AngryGoat } from './game/angryGoat.js';
import { TrackMinimap } from './game/minimap.js';

// DOM references
const viewportEl = document.getElementById('game-viewport');
const selectScreen = document.getElementById('select-screen');
const racerGridEl = document.getElementById('racer-grid');
const startRaceBtn = document.getElementById('start-race-btn');
const autoGasToggle = document.getElementById('auto-gas-toggle');
const lapsSelect = document.getElementById('laps-select');

const raceHud = document.getElementById('race-hud');
const speedLinesEl = document.getElementById('speed-lines');
const posNumberEl = document.getElementById('pos-number');
const posSuffixEl = document.getElementById('pos-suffix');
const hudLapEl = document.getElementById('hud-lap');
const hudTimerEl = document.getElementById('hud-timer');
const hudSpeedEl = document.getElementById('hud-speed');
const hudPlayerAvatar = document.getElementById('hud-player-avatar');
const hudPlayerName = document.getElementById('hud-player-name');
const boostMeterFill = document.getElementById('boost-meter-fill');
const countdownBanner = document.getElementById('countdown-banner');
const eventToast = document.getElementById('event-toast');
const eventToastImg = document.getElementById('event-toast-img');
const eventToastTitle = document.getElementById('event-toast-title');
const eventToastSub = document.getElementById('event-toast-sub');
const muteBtn = document.getElementById('mute-btn');
const changeRacerBtn = document.getElementById('change-racer-btn');
const minimapCanvas = document.getElementById('minimap-canvas');

const resultsScreen = document.getElementById('results-screen');
const resultsTitle = document.getElementById('results-title');
const resultsSubtitle = document.getElementById('results-subtitle');
const standingsList = document.getElementById('standings-list');
const raceAgainBtn = document.getElementById('race-again-btn');
const pickRacerBtn = document.getElementById('pick-racer-btn');

// Three.js Scene Setup
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x9be2ff, 0.0022);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.4, 700);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
viewportEl.appendChild(renderer.domElement);

// Bright, sunny fairytale cartoon lighting
const hemiLight = new THREE.HemisphereLight(0xd9f4ff, 0x55b848, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff9e6, 1.25);
sunLight.position.set(85, 135, 65);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 380;
const d = 175;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
scene.add(sunLight);

// Build Track, Fairytale World, Powerups, Angry Goat & Minimap
const textureLoader = new THREE.TextureLoader();
const sound = new SoundEngine();
const track = new FairytaleTrack();
scene.add(track.group);

const world = new FairytaleWorld(scene, track, textureLoader);
const powerups = new PowerupManager(scene, track, textureLoader);
const angryGoat = new AngryGoat(scene, track);
const minimap = new TrackMinimap(minimapCanvas, track);

// Game State
let selectedRacerId = 'levi';
let totalLaps = 3;
let autoGas = false;
let gamePhase = 'select'; // 'select' | 'countdown' | 'racing' | 'finished'
let karts = [];
let playerKart = null;
let raceTime = 0;
let countdownTimer = 0;
let lastCountdownNum = 4;
let toastTimer = 0;
let camShake = 0;
let camPosSmooth = new THREE.Vector3(0, 12, 65);
let camLookSmooth = new THREE.Vector3(0, 2, 0);

// Controls State
const input = {
  left: false,
  right: false,
  gas: false,
  brake: false,
  hop: false,
  lookBack: false,
};

function formatTime(sec) {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return `${mins}:${whole.toString().padStart(2, '0')}.${tenths}`;
}

function ordinalSuffix(rank) {
  if (rank === 1) return 'ST';
  if (rank === 2) return 'ND';
  if (rank === 3) return 'RD';
  return 'TH';
}

function showEventToast(imgSrc, title, sub, isDanger = false, duration = 2.0) {
  eventToastImg.src = imgSrc;
  eventToastTitle.textContent = title;
  eventToastSub.textContent = sub;
  eventToast.classList.toggle('toast-danger', isDanger);
  eventToast.classList.remove('hidden');
  toastTimer = duration;
}

// Build Character Select Cards
function buildRacerSelectUI() {
  racerGridEl.innerHTML = '';
  for (const racer of RACERS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = `select-${racer.id}`;
    btn.className = `racer-card${racer.id === selectedRacerId ? ' selected' : ''}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(racer.id === selectedRacerId));
    btn.innerHTML = `
      <div class="racer-portrait-wrap">
        <img src="${racer.portrait}" alt="${racer.name} cartoon portrait" />
      </div>
      <div class="racer-name">${racer.name}</div>
      <div class="racer-tagline">${racer.tagline}</div>
      <span class="racer-kart-pill" style="background:${racer.kartBadgeBg};">${racer.kartLabel}</span>
    `;
    btn.addEventListener('click', () => {
      selectedRacerId = racer.id;
      sound.playTone(racer.hornFreq, 0.12, 'triangle', 0.08);
      updateRacerSelectHighlight();
    });
    racerGridEl.appendChild(btn);
  }
}

function updateRacerSelectHighlight() {
  for (const racer of RACERS) {
    const el = document.getElementById(`select-${racer.id}`);
    if (!el) continue;
    const isSel = racer.id === selectedRacerId;
    el.classList.toggle('selected', isSel);
    el.setAttribute('aria-checked', String(isSel));
  }
}

function clearKarts() {
  for (const k of karts) {
    scene.remove(k.mesh);
  }
  karts = [];
  playerKart = null;
}

function startNewRace() {
  clearKarts();
  powerups.reset();
  angryGoat.reset();

  totalLaps = parseInt(lapsSelect.value, 10) || 3;
  autoGas = autoGasToggle.checked;

  // Put player at grid slot 0 (or 3 for classic Mario Kart comeback? Slot 1 front-row right feels super rewarding for kids!)
  const chosen = RACERS.find((r) => r.id === selectedRacerId) || RACERS[0];
  const others = RACERS.filter((r) => r.id !== chosen.id);
  const lineup = [others[0], chosen, others[1], others[2]];

  lineup.forEach((racer, gridIdx) => {
    const isPlayer = racer.id === chosen.id;
    const kart = new Kart(racer, isPlayer, track, gridIdx);
    scene.add(kart.mesh);
    karts.push(kart);
    if (isPlayer) playerKart = kart;
  });

  // Update HUD player plate (using preloaded in-memory data URL for zero-latency rendering)
  hudPlayerAvatar.src = getCachedSrc(chosen.id);
  hudPlayerName.textContent = chosen.name.toUpperCase();
  hudLapEl.textContent = `1 / ${totalLaps}`;
  hudTimerEl.textContent = '0:00.0';
  hudSpeedEl.textContent = '0';
  boostMeterFill.style.width = '0%';

  selectScreen.classList.add('hidden');
  resultsScreen.classList.add('hidden');
  raceHud.classList.remove('hidden');
  eventToast.classList.add('hidden');
  speedLinesEl.classList.add('hidden');

  // Snap camera right behind player kart on starting grid
  const startSample = track.sampleAtDistance(playerKart.s);
  camPosSmooth
    .copy(playerKart.mesh.position)
    .addScaledVector(startSample.tangent, -11.2)
    .add(new THREE.Vector3(0, 5.4, 0));
  camLookSmooth.copy(playerKart.mesh.position).addScaledVector(startSample.tangent, 16);

  gamePhase = 'countdown';
  countdownTimer = 3.2;
  lastCountdownNum = 4;
  raceTime = 0;
  toastTimer = 0;
  camShake = 0;

  sound.ensureContext();
  sound.startEngine();
}

function returnToSelectScreen() {
  sound.stopMusic();
  sound.stopEngine();
  gamePhase = 'select';
  raceHud.classList.add('hidden');
  resultsScreen.classList.add('hidden');
  speedLinesEl.classList.add('hidden');
  selectScreen.classList.remove('hidden');
  clearKarts();
}

function finishRace() {
  gamePhase = 'finished';
  sound.stopMusic();
  sound.stopEngine();
  sound.playVictoryFanfare();
  speedLinesEl.classList.add('hidden');

  // Assign projected finish times for any AI karts still on track
  const targetDist = totalLaps * track.totalLength;
  for (const k of karts) {
    if (!k.finished) {
      const remaining = Math.max(5, targetDist - k.totalDistance);
      k.finishTime = raceTime + remaining / 35;
    }
  }

  const sorted = [...karts].sort((a, b) => a.finishTime - b.finishTime);
  const playerRank = sorted.findIndex((k) => k.isPlayer) + 1;

  if (playerRank === 1) {
    resultsTitle.textContent = `1ST PLACE! ${playerKart.racer.name.toUpperCase()} WINS!`;
    resultsSubtitle.textContent = 'Fairytale Grand Prix Champion!';
  } else {
    resultsTitle.textContent = `${playerRank}${ordinalSuffix(playerRank)} PLACE! GREAT RACE!`;
    resultsSubtitle.textContent = `${sorted[0].racer.name} took the crown this time — try again!`;
  }

  standingsList.innerHTML = '';
  const medals = ['🥇', '🥈', '🥉', '4th'];
  sorted.forEach((k, idx) => {
    const li = document.createElement('li');
    li.className = `standing-row${k.isPlayer ? ' is-player' : ''}`;
    li.innerHTML = `
      <span class="standing-rank">${medals[idx] || idx + 1}</span>
      <img class="standing-avatar" src="${getCachedSrc(k.racer.id)}" alt="${k.racer.name}" />
      <span class="standing-name">${k.racer.name}${k.isPlayer ? ' (YOU)' : ''}</span>
      <span class="standing-time">${formatTime(k.finishTime)}</span>
    `;
    standingsList.appendChild(li);
  });

  resultsScreen.classList.remove('hidden');
}

// Event Listeners
startRaceBtn.addEventListener('click', startNewRace);
raceAgainBtn.addEventListener('click', startNewRace);
pickRacerBtn.addEventListener('click', returnToSelectScreen);
changeRacerBtn.addEventListener('click', returnToSelectScreen);

muteBtn.addEventListener('click', () => {
  const next = !sound.muted;
  sound.setMuted(next);
  muteBtn.textContent = next ? 'SFX OFF' : 'SFX ON';
});

function setKey(code, pressed) {
  switch (code) {
    case 'ArrowLeft':
    case 'KeyA':
      input.left = pressed;
      break;
    case 'ArrowRight':
    case 'KeyD':
      input.right = pressed;
      break;
    case 'ArrowUp':
    case 'KeyW':
      input.gas = pressed;
      break;
    case 'ArrowDown':
    case 'KeyS':
      input.brake = pressed;
      break;
    case 'Space':
      input.hop = pressed;
      break;
    case 'KeyB':
      input.lookBack = pressed;
      break;
    case 'KeyH':
      if (pressed && playerKart && gamePhase === 'racing') {
        sound.playHorn(playerKart.racer.hornFreq);
      }
      break;
    default:
      break;
  }
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (gamePhase === 'select') {
    const idx = RACERS.findIndex((r) => r.id === selectedRacerId);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      selectedRacerId = RACERS[(idx + 1) % RACERS.length].id;
      updateRacerSelectHighlight();
    } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      selectedRacerId = RACERS[(idx - 1 + RACERS.length) % RACERS.length].id;
      updateRacerSelectHighlight();
    } else if (e.code === 'Enter') {
      startNewRace();
    }
    return;
  }
  setKey(e.code, true);
});

window.addEventListener('keyup', (e) => {
  setKey(e.code, false);
});

// Touch Controls Binding
function bindTouchButton(id, field) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = (e) => {
    e.preventDefault();
    input[field] = true;
  };
  const end = (e) => {
    e.preventDefault();
    input[field] = false;
  };
  el.addEventListener('touchstart', start, { passive: false });
  el.addEventListener('touchend', end, { passive: false });
  el.addEventListener('touchcancel', end, { passive: false });
  el.addEventListener('mousedown', start);
  el.addEventListener('mouseup', end);
  el.addEventListener('mouseleave', end);
}

bindTouchButton('touch-left-btn', 'left');
bindTouchButton('touch-right-btn', 'right');
bindTouchButton('touch-gas-btn', 'gas');
bindTouchButton('touch-hop-btn', 'hop');

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Preload all cartoon portraits, power-ups, and goat icons into memory on startup
preloadAllAssets();

// Initialize Racer Select UI
buildRacerSelectUI();

// Expose helpful state inspection hook for automated playtesting
window.__FAIRYTALE_KART__ = {
  getState: () => ({
    phase: gamePhase,
    selectedRacerId,
    raceTime,
    player: playerKart
      ? {
          name: playerKart.racer.name,
          lap: playerKart.lap,
          speed: playerKart.speed,
          s: playerKart.s,
          y: playerKart.mesh.position.y,
          lateral: playerKart.lateral,
          boostTimer: playerKart.boostTimer,
          knockState: playerKart.knockState,
        }
      : null,
    goatState: angryGoat.state,
  }),
  teleportPlayerToBridge: () => {
    if (!playerKart) return;
    playerKart.totalDistance = track.wrapS(track.bridgeS - track.startS - 22);
    playerKart.s = track.wrapS(track.startS + playerKart.totalDistance);
    playerKart.lateral = 0;
    playerKart.speed = 34;
    playerKart.syncWorldTransform(0, 0);
  },
  teleportPlayerToGoat: () => {
    if (!playerKart) return;
    playerKart.totalDistance = track.wrapS(track.goatS - track.startS - 26);
    playerKart.s = track.wrapS(track.startS + playerKart.totalDistance);
    playerKart.lateral = 0;
    playerKart.speed = 32;
    playerKart.syncWorldTransform(0, 0);
  },
};

// Main Game Loop
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const elapsed = now / 1000;

  if (gamePhase === 'select') {
    // Scenic Fairytale Flyover showing the Bridge, Castle, Rainbow, Animals & Birds!
    const angle = elapsed * 0.16;
    const camX = Math.cos(angle) * 105;
    const camZ = Math.sin(angle) * 95 + 15;
    camera.position.set(camX, 36 + Math.sin(elapsed * 0.4) * 5, camZ);
    camera.lookAt(0, 6, -15);
    camera.fov = 58;
    camera.updateProjectionMatrix();

    world.update(dt, elapsed, []);
    powerups.update(dt, elapsed, [], null, null);
    angryGoat.update(dt, elapsed, [], null, null);
    renderer.render(scene, camera);
    return;
  }

  // Handle Countdown (3 -> 2 -> 1 -> GO!)
  if (gamePhase === 'countdown') {
    countdownTimer -= dt;
    const num = Math.ceil(countdownTimer);
    if (num !== lastCountdownNum && num >= 1 && num <= 3) {
      lastCountdownNum = num;
      countdownBanner.textContent = String(num);
      countdownBanner.classList.remove('hidden', 'go-text');
      // Retrigger pop bounce
      countdownBanner.style.animation = 'none';
      void countdownBanner.offsetWidth;
      countdownBanner.style.animation = '';
      sound.playCountdown(false);
    }
    if (countdownTimer <= 0) {
      gamePhase = 'racing';
      countdownBanner.textContent = 'GO!';
      countdownBanner.classList.add('go-text');
      countdownBanner.style.animation = 'none';
      void countdownBanner.offsetWidth;
      countdownBanner.style.animation = '';
      sound.playCountdown(true);
      sound.startMusic();
      window.setTimeout(() => {
        countdownBanner.classList.add('hidden');
      }, 900);
    }
  }

  const raceActive = gamePhase === 'racing' || gamePhase === 'finished';
  if (gamePhase === 'racing') {
    raceTime += dt;
  }

  const activeControls = {
    ...input,
    gas: autoGas ? !input.brake : input.gas,
  };

  // Update all four family karts
  const playerDist = playerKart ? playerKart.totalDistance : 0;
  for (const k of karts) {
    const wasFinished = k.finished;
    k.update(dt, elapsed, activeControls, raceActive, totalLaps, playerDist, powerups, angryGoat, sound);
    if (!wasFinished && k.finished) {
      k.finishTime = raceTime;
      if (k.isPlayer && gamePhase === 'racing') {
        finishRace();
      }
    }
  }

  resolveKartCollisions(karts);

  // Update Power-ups (Soda, Cake, Chicken Nuggets!)
  powerups.update(
    dt,
    elapsed,
    karts,
    (powerupDef) => {
      showEventToast(getCachedSrc(powerupDef.id), powerupDef.name.toUpperCase(), powerupDef.subtitle, false, 2.1);
    },
    sound
  );

  // Update Angry Goat hazard!
  angryGoat.update(
    dt,
    elapsed,
    karts,
    (hitKart) => {
      if (hitKart.isPlayer) {
        camShake = 0.65;
        showEventToast(
          getCachedSrc('goat'),
          'BAAAH! ANGRY GOAT!',
          'KNOCKED OFF THE TRACK!',
          true,
          2.4
        );
      } else {
        showEventToast(
          getCachedSrc('goat'),
          `${hitKart.racer.name.toUpperCase()} GOT BONKED!`,
          'THE ANGRY GOAT STRUCK!',
          true,
          1.8
        );
      }
    },
    sound
  );

  // Update Fairytale World (flying birds, perched birds, cheering animals, clouds)
  world.update(dt, elapsed, karts);

  // Update Event Toast countdown
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) {
      eventToast.classList.add('hidden');
    }
  }

  // Update Mario Kart Chase Camera & HUD
  if (playerKart) {
    const sample = track.sampleAtDistance(playerKart.s);
    const lookDir = input.lookBack ? -1 : 1;
    const isBoost = playerKart.boostTimer > 0;

    // Snappy Mario Kart chase camera that stays right behind the player even during 114 MPH boosts
    const camBackDist = isBoost ? 9.4 : 11.0;
    const desiredCamPos = playerKart.mesh.position
      .clone()
      .addScaledVector(sample.tangent, -camBackDist * lookDir)
      .add(new THREE.Vector3(0, 5.4, 0));

    // Subtle camera shake when bonked by Angry Goat
    if (camShake > 0) {
      camShake = Math.max(0, camShake - dt * 1.4);
      desiredCamPos.x += (Math.random() - 0.5) * camShake * 2.2;
      desiredCamPos.y += (Math.random() - 0.5) * camShake * 1.6;
    }

    const desiredLookAt = playerKart.mesh.position
      .clone()
      .addScaledVector(sample.tangent, 18 * lookDir)
      .add(new THREE.Vector3(0, 2.0, 0));

    camPosSmooth.lerp(desiredCamPos, Math.min(1, dt * 13.5));
    camLookSmooth.lerp(desiredLookAt, Math.min(1, dt * 14.5));

    camera.position.copy(camPosSmooth);
    camera.lookAt(camLookSmooth);

    // Dynamic boost FOV & cartoon speed lines!
    const targetFov = isBoost ? 72 : 62;
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 6);
    camera.updateProjectionMatrix();
    speedLinesEl.classList.toggle('hidden', !isBoost || gamePhase !== 'racing');

    // Update Engine audio pitch
    if (gamePhase === 'racing') {
      sound.updateEngine(playerKart.speed / playerKart.baseMaxSpeed, isBoost);
    }

    // Update HUD numbers
    const sorted = [...karts].sort((a, b) => b.totalDistance - a.totalDistance);
    const rank = sorted.findIndex((k) => k.isPlayer) + 1;
    posNumberEl.textContent = String(rank);
    posSuffixEl.textContent = ordinalSuffix(rank);
    hudLapEl.textContent = `${Math.min(totalLaps, playerKart.lap)} / ${totalLaps}`;
    hudTimerEl.textContent = formatTime(raceTime);

    const mph = Math.max(0, Math.round(playerKart.speed * 1.78));
    hudSpeedEl.textContent = String(mph);

    const boostPct =
      playerKart.boostTimer > 0
        ? Math.min(100, (playerKart.boostTimer / Math.max(0.1, playerKart.boostMaxDuration)) * 100)
        : Math.min(100, playerKart.driftCharge * 90);
    boostMeterFill.style.width = `${boostPct}%`;

    minimap.draw(karts, angryGoat);

    // Keep rival overhead medallions unobtrusive if a rival passes right next to the camera lens
    for (const k of karts) {
      if (k.visual.overheadTag) {
        const camDist = k.mesh.position.distanceTo(camera.position);
        k.visual.overheadTag.visible = camDist > 8.5;
      }
    }
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
