export class TrackMinimap {
  constructor(canvas, track) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.track = track;

    const pad = 18;
    const spanX = track.maxX - track.minX;
    const spanZ = track.maxZ - track.minZ;
    const maxSpan = Math.max(spanX, spanZ);

    this.scale = (canvas.width - pad * 2) / maxSpan;
    this.offsetX = (canvas.width - spanX * this.scale) / 2 - track.minX * this.scale;
    this.offsetZ = (canvas.height - spanZ * this.scale) / 2 - track.minZ * this.scale;
  }

  toMap(x, z) {
    return [x * this.scale + this.offsetX, z * this.scale + this.offsetZ];
  }

  draw(karts, goat) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle meadow tint
    ctx.fillStyle = '#dff7d4';
    ctx.fillRect(0, 0, w, h);

    const frames = this.track.frames;

    // 1. Draw lower/ground track outline + road fill
    const strokeTrack = (onlyBridge, width, color) => {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      let drawing = false;
      ctx.beginPath();
      for (let i = 0; i <= frames.length; i += 2) {
        const f = frames[i % frames.length];
        const match = onlyBridge ? f.isBridge : !f.isBridge;
        const [mx, my] = this.toMap(f.pos.x, f.pos.z);
        if (match) {
          if (!drawing) {
            ctx.moveTo(mx, my);
            drawing = true;
          } else {
            ctx.lineTo(mx, my);
          }
        } else {
          drawing = false;
        }
      }
      ctx.stroke();
    };

    // Ground loop first
    strokeTrack(false, 12, '#1b2240');
    strokeTrack(false, 8, '#7a849e');

    // Fairytale Tunnel highlight
    ctx.lineWidth = 13;
    ctx.strokeStyle = '#38a846';
    ctx.lineCap = 'round';
    ctx.beginPath();
    let inTun = false;
    for (let i = 0; i < frames.length; i += 2) {
      const f = frames[i];
      if (f.isTunnel) {
        const [mx, my] = this.toMap(f.pos.x, f.pos.z);
        if (!inTun) {
          ctx.moveTo(mx, my);
          inTun = true;
        } else {
          ctx.lineTo(mx, my);
        }
      } else {
        inTun = false;
      }
    }
    ctx.stroke();

    // Overpass bridge drawn ON TOP so crossover is unmistakable!
    strokeTrack(true, 14, '#1b2240');
    strokeTrack(true, 9, '#d99b52');

    // Start/Finish tick mark
    const st = this.track.sampleAtDistance(this.track.startS);
    const [sx, sy] = this.toMap(st.pos.x, st.pos.z);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1b2240';
    ctx.lineWidth = 2;
    ctx.fillRect(sx - 6, sy - 3, 12, 6);
    ctx.strokeRect(sx - 6, sy - 3, 12, 6);

    // Angry Goat pulsing danger marker
    if (goat) {
      const gp = goat.getWorldPosition();
      const [gx, gy] = this.toMap(gp.x, gp.z);
      ctx.fillStyle = '#ff3b3b';
      ctx.beginPath();
      ctx.arc(gx, gy, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Draw AI karts first, then player kart on top
    const ordered = [...karts].sort((a, b) => (a.isPlayer ? 1 : -1) - (b.isPlayer ? 1 : -1));
    for (const k of ordered) {
      const [kx, ky] = this.toMap(k.mesh.position.x, k.mesh.position.z);
      const r = k.isPlayer ? 6.5 : 4.8;

      if (k.isPlayer) {
        ctx.fillStyle = '#ffe44d';
        ctx.beginPath();
        ctx.arc(kx, ky, r + 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = k.racer.kartBadgeBg;
      ctx.beginPath();
      ctx.arc(kx, ky, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1b2240';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}
