// Canvas 2D drawing for Gym Class: a gym-floor backdrop, the mirrored camera
// image, the player's tracked skeleton, Coach Whiskers acting out each move,
// and the on-stage counters.

const BONES = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27],
  [24, 26], [26, 28], [27, 31], [28, 32],
];
const ORANGE = '#ffb347';
const LIME = '#a6ff6b';
const CREAM = '#fff4e2';
const TAU = Math.PI * 2;

export class GymRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.background = document.createElement('canvas');
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.width = 960;
    this.height = 540;
    this.viewport = { x: 0, y: 0, width: 960, height: 540 };
    this.pops = [];
    this.lastSize = '';
  }

  resize() {
    const width = this.canvas.clientWidth || 960;
    const height = this.canvas.clientHeight || 540;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const size = `${width}:${height}:${ratio}`;
    if (size === this.lastSize) return;
    this.lastSize = size;
    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.background.width = this.canvas.width;
    this.background.height = this.canvas.height;
    const bg = this.background.getContext('2d');
    bg.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.drawGym(bg);
  }

  // Wooden gym floor with court lines and a back wall.
  drawGym(ctx) {
    const { width: w, height: h } = this;
    const wall = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    wall.addColorStop(0, '#141b2e');
    wall.addColorStop(1, '#1f2740');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h * 0.62);
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let x = 0; x < w; x += 46) ctx.fillRect(x, 0, 2, h * 0.62);
    ctx.fillStyle = 'rgba(255,179,71,0.18)';
    ctx.fillRect(0, h * 0.45, w, 6);
    const floor = ctx.createLinearGradient(0, h * 0.62, 0, h);
    floor.addColorStop(0, '#5a3a1f');
    floor.addColorStop(1, '#2d1d10');
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const y = h * 0.62 + (h * 0.38) * (i / 9) ** 1.4;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,244,226,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.86, w * 0.16, h * 0.07, 0, 0, TAU);
    ctx.moveTo(w * 0.08, h * 0.7); ctx.lineTo(w * 0.92, h * 0.7);
    ctx.moveTo(w / 2, h * 0.7); ctx.lineTo(w / 2, h);
    ctx.stroke();
    // Basketball hoops on the wall.
    for (const x of [w * 0.12, w * 0.88]) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x - 34, h * 0.12, 68, 44);
      ctx.strokeStyle = 'rgba(255,179,71,0.55)';
      ctx.beginPath(); ctx.ellipse(x, h * 0.12 + 50, 18, 5, 0, 0, TAU); ctx.stroke();
    }
  }

  render(scene) {
    this.resize();
    const ctx = this.context;
    const video = scene.video;
    const hasVideo = video && video.readyState >= 2 && video.videoWidth > 0;
    const aspect = hasVideo ? video.videoWidth / video.videoHeight : 16 / 9;
    const width = Math.min(this.width, this.height * aspect);
    const height = width / aspect;
    this.viewport = { x: (this.width - width) / 2, y: (this.height - height) / 2, width, height };
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.drawImage(this.background, 0, 0, this.width, this.height);
    if (hasVideo) {
      const r = this.viewport;
      ctx.save();
      ctx.translate(r.x + r.width, r.y);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, r.width, r.height);
      ctx.restore();
      ctx.fillStyle = 'rgba(10, 12, 24, 0.18)';
      ctx.fillRect(r.x, r.y, r.width, r.height);
    }
    if (scene.landmarks) this.drawSkeleton(scene.landmarks, this.viewport, scene.highlight);
    if (scene.coach) {
      // Without a camera the coach takes centre stage; with one, a corner card.
      const big = !hasVideo;
      const box = big
        ? { x: this.viewport.x, y: this.viewport.y, width: this.viewport.width, height: this.viewport.height }
        : { x: this.width - this.width * 0.27 - 14, y: 14, width: this.width * 0.27, height: this.width * 0.27 / (16 / 9) };
      if (!big) {
        ctx.fillStyle = 'rgba(12, 14, 28, 0.82)';
        roundRect(ctx, box.x, box.y, box.width, box.height, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,179,71,0.6)';
        ctx.stroke();
        ctx.fillStyle = ORANGE;
        ctx.font = `700 ${Math.max(9, box.width * 0.045)}px Orbitron, sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillText('COACH SHOWS YOU', box.x + 10, box.y + 18);
      }
      this.drawCoach(scene.coach, box, scene.time || 0);
    }
    this.drawHud(scene);
    this.drawPops(Math.max(0, Math.min(scene.delta || 0, 0.1)));
    return this.viewport;
  }

  drawSkeleton(points, rect, highlight = []) {
    const ctx = this.context;
    const map = p => [rect.x + p.x * rect.width, rect.y + p.y * rect.height];
    const ok = p => p && p.visibility >= 0.5;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(3, rect.height * 0.009);
    ctx.strokeStyle = 'rgba(166,255,107,0.85)';
    ctx.shadowColor = LIME;
    ctx.shadowBlur = this.reducedMotion ? 0 : 10;
    ctx.beginPath();
    for (const [a, b] of BONES) {
      if (!ok(points[a]) || !ok(points[b])) continue;
      ctx.moveTo(...map(points[a]));
      ctx.lineTo(...map(points[b]));
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    for (const index of [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
      if (!ok(points[index])) continue;
      const [x, y] = map(points[index]);
      const hot = highlight.includes(index);
      ctx.fillStyle = hot ? ORANGE : CREAM;
      ctx.beginPath();
      ctx.arc(x, y, hot ? rect.height * 0.014 : rect.height * 0.008, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // Coach Whiskers: a stick-figure cat in a gym shirt with a whistle.
  drawCoach(points, box, time) {
    const ctx = this.context;
    const map = p => [box.x + p.x * box.width, box.y + p.y * box.height];
    const unit = box.height;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Shadow on the floor.
    const [fx] = map(points[23]);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(fx, box.y + unit * 0.93, unit * 0.12, unit * 0.02, 0, 0, TAU);
    ctx.fill();
    const limb = (indices, color, width) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      indices.forEach((index, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, ...map(points[index])));
      ctx.stroke();
    };
    const fur = '#f2a65a';
    // Legs (shorts colour at the top), arms, then the shirt body.
    limb([23, 25, 27, 31], fur, unit * 0.035);
    limb([24, 26, 28, 32], fur, unit * 0.035);
    limb([11, 13, 15], fur, unit * 0.03);
    limb([12, 14, 16], fur, unit * 0.03);
    const [lsx, lsy] = map(points[11]);
    const [rsx, rsy] = map(points[12]);
    const [lhx, lhy] = map(points[23]);
    const [rhx, rhy] = map(points[24]);
    ctx.fillStyle = '#2f80ed';
    ctx.beginPath();
    ctx.moveTo(lsx - unit * 0.012, lsy - unit * 0.01);
    ctx.lineTo(rsx + unit * 0.012, rsy - unit * 0.01);
    ctx.lineTo(rhx + unit * 0.02, rhy + unit * 0.03);
    ctx.lineTo(lhx - unit * 0.02, lhy + unit * 0.03);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.font = `900 ${unit * 0.04}px Orbitron, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('K', (lsx + rsx + lhx + rhx) / 4, (lsy + rsy + lhy + rhy) / 4 + unit * 0.015);
    // Whistle on a lanyard.
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = unit * 0.004;
    const neck = [(lsx + rsx) / 2, (lsy + rsy) / 2];
    ctx.beginPath(); ctx.moveTo(neck[0] - unit * 0.02, neck[1]); ctx.lineTo(neck[0], neck[1] + unit * 0.06); ctx.lineTo(neck[0] + unit * 0.02, neck[1]); ctx.stroke();
    ctx.fillStyle = '#d9d9d9';
    ctx.beginPath(); ctx.arc(neck[0], neck[1] + unit * 0.065, unit * 0.01, 0, TAU); ctx.fill();
    // Head with ears, eyes, nose and whiskers.
    const [hx, hy] = map(points[0]);
    const r = unit * 0.055;
    ctx.fillStyle = fur;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(hx + s * r * 0.85, hy - r * 0.35);
      ctx.lineTo(hx + s * r * 0.75, hy - r * 1.35);
      ctx.lineTo(hx + s * r * 0.2, hy - r * 0.85);
      ctx.fill();
    }
    ctx.beginPath(); ctx.arc(hx, hy, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(hx - r, hy - r * 0.62, r * 2, r * 0.25);
    const blink = !this.reducedMotion && time % 4 < 0.12;
    ctx.fillStyle = '#1b1b1b';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(hx + s * r * 0.38, hy - r * 0.05, r * 0.11, blink ? r * 0.02 : r * 0.16, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#ff7aa2';
    ctx.beginPath(); ctx.arc(hx, hy + r * 0.25, r * 0.09, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(40,20,10,0.7)';
    ctx.lineWidth = unit * 0.003;
    ctx.beginPath();
    for (const s of [-1, 1]) for (const d of [-0.12, 0.08]) {
      ctx.moveTo(hx + s * r * 0.25, hy + r * 0.3);
      ctx.lineTo(hx + s * r * 1.15, hy + r * (0.3 + d));
    }
    ctx.stroke();
    ctx.restore();
  }

  drawHud(scene) {
    const ctx = this.context;
    const { width: w, height: h } = this;
    const step = scene.step;
    ctx.save();
    if (step && ['ready', 'active'].includes(scene.phase)) {
      const label = `${scene.stepNumber} / ${scene.stepCount}  ·  ${step.name.toUpperCase()}`;
      ctx.font = `700 ${Math.max(11, w * 0.017)}px Orbitron, sans-serif`;
      const textWidth = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(12, 14, 28, 0.78)';
      roundRect(ctx, 14, 14, textWidth + 28, w * 0.017 + 20, 8);
      ctx.fill();
      ctx.fillStyle = CREAM;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 28, 14 + (w * 0.017 + 20) / 2);
    }
    if (step && scene.phase === 'active') {
      // Progress ring with the count in the middle.
      const radius = Math.min(w, h) * 0.12;
      const cx = 22 + radius;
      const cy = h - 22 - radius;
      const progress = Math.min(1, scene.progress / step.target);
      ctx.fillStyle = 'rgba(12, 14, 28, 0.78)';
      ctx.beginPath(); ctx.arc(cx, cy, radius + 8, 0, TAU); ctx.fill();
      ctx.lineWidth = radius * 0.16;
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.arc(cx, cy, radius, 0, TAU); ctx.stroke();
      ctx.strokeStyle = progress >= 1 ? LIME : ORANGE;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + progress * TAU); ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 ${radius * 0.62}px Orbitron, sans-serif`;
      ctx.fillText(String(Math.floor(scene.progress)), cx, cy - radius * 0.08);
      ctx.font = `600 ${radius * 0.2}px Orbitron, sans-serif`;
      ctx.fillStyle = '#c9b9a3';
      ctx.fillText(step.kind === 'hold' ? `OF ${step.target}s` : `OF ${step.target}`, cx, cy + radius * 0.42);
      if (scene.lost) {
        ctx.fillStyle = 'rgba(12, 14, 28, 0.85)';
        roundRect(ctx, w / 2 - 190, h / 2 - 28, 380, 56, 10);
        ctx.fill();
        ctx.fillStyle = ORANGE;
        ctx.font = `700 ${Math.max(12, w * 0.016)}px Orbitron, sans-serif`;
        ctx.fillText('COACH CAN’T SEE YOU', w / 2, h / 2);
      }
    }
    if (scene.phase === 'ready' || scene.phase === 'rest') {
      const resting = scene.phase === 'rest';
      ctx.fillStyle = 'rgba(12, 14, 28, 0.8)';
      const bw = Math.min(w * 0.42, 400);
      const bx = scene.coach && !scene.video ? 14 : (w - bw) / 2;
      const by = h - 14 - h * 0.3;
      roundRect(ctx, bx, by, bw, h * 0.3, 12);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = resting ? LIME : ORANGE;
      ctx.font = `700 ${h * 0.035}px Orbitron, sans-serif`;
      ctx.fillText(resting ? 'REST & BREATHE' : 'GET READY', bx + bw / 2, by + h * 0.05);
      ctx.fillStyle = CREAM;
      ctx.font = `900 ${h * 0.12}px Orbitron, sans-serif`;
      ctx.fillText(String(Math.max(1, Math.ceil(scene.timer))), bx + bw / 2, by + h * 0.14);
      if (scene.nextLabel) {
        ctx.font = `600 ${h * 0.03}px Rajdhani, sans-serif`;
        ctx.fillStyle = '#d8c8b2';
        ctx.fillText(scene.nextLabel, bx + bw / 2, by + h * 0.24);
      }
    }
    ctx.restore();
  }

  pop(label) {
    this.pops.push({ label, age: 0, x: 0.5 + (Math.random() - 0.5) * 0.2 });
    if (this.pops.length > 8) this.pops.shift();
  }

  drawPops(delta) {
    const ctx = this.context;
    ctx.save();
    ctx.textAlign = 'center';
    for (const pop of this.pops) {
      pop.age += delta;
      const fade = 1 - pop.age / 1.1;
      if (fade <= 0) continue;
      ctx.globalAlpha = fade;
      ctx.fillStyle = LIME;
      ctx.font = `900 ${this.height * 0.07}px Orbitron, sans-serif`;
      ctx.fillText(pop.label, this.width * pop.x, this.height * (0.4 - pop.age * 0.12));
    }
    this.pops = this.pops.filter(pop => pop.age < 1.1);
    ctx.restore();
  }
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}
