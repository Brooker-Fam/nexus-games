// Turns MediaPipe pose landmarks into exercise reps and hold time.
//
// Coordinates follow the mirrored camera image: x and y run 0..1 across the
// frame, and x distances are multiplied by the frame's aspect ratio so they
// compare with vertical ones. Every threshold is relative to the player's own
// torso, shoulders or legs, so no height calibration is needed.
//
// Landmark indices: 0 nose, 11/12 shoulders, 15/16 wrists, 23/24 hips,
// 25/26 knees, 27/28 ankles. Lower-numbered ones are the player's left.

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function visible(point) {
  return Boolean(point) && Number.isFinite(point.x) && Number.isFinite(point.y)
    && point.visibility >= 0.55 && point.x > 0.015 && point.x < 0.985 && point.y > 0.015 && point.y < 0.985;
}

// Points the whole class needs in view before it starts.
export const FULL_BODY = Object.freeze([0, 11, 12, 15, 16, 23, 24, 25, 26, 27, 28]);

export function allVisible(points, indices = FULL_BODY) {
  return indices.every(index => visible(points?.[index]));
}

const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const torso = p => mid(p[23], p[24]).y - mid(p[11], p[12]).y;
const shoulderWidth = (p, aspect) => Math.abs(p[11].x - p[12].x) * aspect;
// Thigh-to-shin height ratio per leg: about 1 standing, near 0 at a deep squat.
const legRatio = (p, hip, knee, ankle) => (p[knee].y - p[hip].y) / Math.max(0.01, p[ankle].y - p[knee].y);
const squatRatio = p => (legRatio(p, 23, 25, 27) + legRatio(p, 24, 26, 28)) / 2;
const SIDES = [['left', 0], ['right', 1]];

// Each detector returns 'prep', 'goal' or null (in between). A rep counts on
// reaching 'goal' after 'prep'; the gap between the two thresholds keeps
// tracking jitter from counting twice. Two-sided moves use `side` and count
// each side on its own. Holds return true while the pose is held.
export const DETECTORS = Object.freeze({
  jacks: {
    needs: [0, 11, 12, 15, 16, 27, 28],
    measure(p, aspect) {
      const width = shoulderWidth(p, aspect);
      const feet = Math.abs(p[27].x - p[28].x) * aspect;
      const shoulders = mid(p[11], p[12]).y;
      if (p[15].y < p[0].y && p[16].y < p[0].y && feet > width * 1.35) return 'goal';
      if (p[15].y > shoulders && p[16].y > shoulders && feet < width * 1.1) return 'prep';
      return null;
    },
  },
  squats: {
    needs: [23, 24, 25, 26, 27, 28],
    measure(p) {
      const ratio = squatRatio(p);
      if (ratio < 0.6) return 'prep';
      if (ratio > 0.88) return 'goal';
      return null;
    },
  },
  miniSquats: {
    needs: [23, 24, 25, 26, 27, 28],
    measure(p) {
      const ratio = squatRatio(p);
      if (ratio < 0.78) return 'prep';
      if (ratio > 0.9) return 'goal';
      return null;
    },
  },
  highKnees: {
    needs: [11, 12, 23, 24, 25, 26],
    side(p, index) {
      const length = torso(p);
      const lift = p[25 + index].y - p[23 + index].y;
      if (lift < length * 0.25) return 'goal';
      if (lift > length * 0.55) return 'prep';
      return null;
    },
  },
  march: {
    needs: [11, 12, 23, 24, 25, 26],
    side(p, index) {
      const length = torso(p);
      const lift = p[25 + index].y - p[23 + index].y;
      if (lift < length * 0.45) return 'goal';
      if (lift > length * 0.6) return 'prep';
      return null;
    },
  },
  punches: {
    needs: [0, 11, 12, 15, 16],
    side(p, index) {
      if (p[15 + index].y < p[0].y) return 'goal';
      if (p[15 + index].y > p[11 + index].y) return 'prep';
      return null;
    },
  },
  reach: {
    needs: [0, 11, 12, 15, 16],
    measure(p) {
      const shoulders = mid(p[11], p[12]).y;
      if (p[15].y < p[0].y && p[16].y < p[0].y) return 'goal';
      if (p[15].y > shoulders + torso(p) * 0.15 && p[16].y > shoulders + torso(p) * 0.15) return 'prep';
      return null;
    },
  },
  toeTouch: {
    needs: [11, 12, 15, 16, 25, 26],
    measure(p) {
      const knees = mid(p[25], p[26]).y;
      const shoulders = mid(p[11], p[12]).y;
      if (p[15].y < shoulders && p[16].y < shoulders) return 'prep';
      if (p[15].y > knees && p[16].y > knees) return 'goal';
      return null;
    },
  },
  sideReach: {
    needs: [11, 12, 23, 24],
    side(p, index, aspect) {
      const length = Math.max(0.05, torso(p));
      const lean = (mid(p[11], p[12]).x - mid(p[23], p[24]).x) * aspect / length;
      const toward = index === 0 ? -lean : lean;
      if (toward > 0.22) return 'goal';
      if (toward < 0.1) return 'prep';
      return null;
    },
  },
  flamingo: {
    needs: [11, 12, 23, 24, 27, 28],
    hold: p => Math.abs(p[27].y - p[28].y) > torso(p) * 0.2,
  },
  airplane: {
    needs: [11, 12, 15, 16],
    hold(p, aspect) {
      const length = torso(p);
      const level = Math.abs(p[15].y - p[11].y) < length * 0.3 && Math.abs(p[16].y - p[12].y) < length * 0.3;
      return level && Math.abs(p[15].x - p[16].x) * aspect > shoulderWidth(p, aspect) * 2.4;
    },
  },
  chairHold: {
    needs: [23, 24, 25, 26, 27, 28],
    hold: p => squatRatio(p) < 0.7,
  },
  // ── Taekwondo ──
  // Front kick: the kicking foot rises to about hip height, then lands level
  // with the standing foot again.
  frontKick: {
    needs: [11, 12, 23, 24, 25, 26, 27, 28],
    side(p, index) {
      const length = torso(p);
      const ankle = p[27 + index];
      if (ankle.y < p[23 + index].y + length * 0.3) return 'goal';
      if (ankle.y > p[28 - index].y - length * 0.12) return 'prep';
      return null;
    },
  },
  // Low front kick: the foot only needs to reach the standing knee's height.
  lowKick: {
    needs: [11, 12, 23, 24, 25, 26, 27, 28],
    side(p, index) {
      const length = torso(p);
      const ankle = p[27 + index];
      if (ankle.y < p[26 - index].y + length * 0.05) return 'goal';
      if (ankle.y > p[28 - index].y - length * 0.12) return 'prep';
      return null;
    },
  },
  // Side kick: the foot travels out to the side and well off the floor.
  sideKick: {
    needs: [11, 12, 23, 24, 25, 26, 27, 28],
    side(p, index, aspect) {
      const length = torso(p);
      const away = index === 0 ? -1 : 1;
      const out = (p[27 + index].x - p[23 + index].x) * aspect * away;
      const rise = p[28 - index].y - p[27 + index].y;
      if (out > length * 0.9 && rise > length * 0.5) return 'goal';
      if (out < length * 0.5 && rise < length * 0.2) return 'prep';
      return null;
    },
  },
  // Middle punch: from a fist chambered at the hip to a fist in front of the
  // chest, near the body's centre line.
  tkdPunch: {
    needs: [11, 12, 15, 16, 23, 24],
    side(p, index, aspect) {
      const length = torso(p);
      const shoulders = mid(p[11], p[12]);
      const wrist = p[15 + index];
      const centred = Math.abs(wrist.x - shoulders.x) * aspect < shoulderWidth(p, aspect) * 0.75;
      if (centred && wrist.y > shoulders.y - length * 0.15 && wrist.y < shoulders.y + length * 0.4) return 'goal';
      if (wrist.y > shoulders.y + length * 0.6) return 'prep';
      return null;
    },
  },
  // High block: the forearm sweeps up above the head.
  highBlock: {
    needs: [0, 11, 12, 15, 16, 23, 24],
    side(p, index) {
      const wrist = p[15 + index];
      if (wrist.y < p[0].y) return 'goal';
      if (wrist.y > p[11 + index].y + torso(p) * 0.3) return 'prep';
      return null;
    },
  },
  // Low block: the fist starts up by the shoulder and sweeps down and out past
  // the hip on the same side.
  lowBlock: {
    needs: [11, 12, 15, 16, 23, 24],
    side(p, index, aspect) {
      const length = torso(p);
      const away = index === 0 ? -1 : 1;
      const wrist = p[15 + index];
      if (wrist.y > p[23 + index].y + length * 0.05 && (wrist.x - p[23 + index].x) * aspect * away > length * 0.1) return 'goal';
      if (wrist.y < p[11 + index].y + length * 0.25) return 'prep';
      return null;
    },
  },
  horseStance: {
    needs: [11, 12, 23, 24, 25, 26, 27, 28],
    hold: (p, aspect) => Math.abs(p[27].x - p[28].x) * aspect > shoulderWidth(p, aspect) * 1.6 && squatRatio(p) < 0.85,
  },
  // Kick chamber: one knee lifted close to hip height.
  chamber: {
    needs: [11, 12, 23, 24, 25, 26],
    hold: p => Math.min(p[25].y - p[23].y, p[26].y - p[24].y) < torso(p) * 0.35,
  },
  // Bow: the head drops from well above the shoulders to about their level.
  bow: {
    needs: [0, 11, 12],
    measure(p, aspect) {
      const height = (mid(p[11], p[12]).y - p[0].y) / Math.max(0.02, shoulderWidth(p, aspect));
      if (height < 0.3) return 'goal';
      if (height > 0.5) return 'prep';
      return null;
    },
  },
});

const MIN_REP_GAP = 0.22;
const MAX_HOLD_GAP = 0.4;

// Counts reps or held seconds for one exercise from a stream of poses.
export class MoveCounter {
  constructor(id, aspect = 16 / 9) {
    this.id = id;
    this.detector = DETECTORS[id];
    this.aspect = aspect;
    this.reset();
  }

  reset() {
    this.armed = [false, false];
    this.lastCount = [-Infinity, -Infinity];
    this.holdTimestamp = null;
    this.holding = false;
  }

  canSee(points) {
    return allVisible(points, this.detector.needs);
  }

  // Returns the reps (or seconds held) gained from this pose.
  update(points, timestamp) {
    if (!this.canSee(points)) {
      this.reset();
      return 0;
    }
    const detector = this.detector;
    if (detector.hold) {
      const holding = detector.hold(points, this.aspect);
      const gap = this.holdTimestamp === null ? Infinity : (timestamp - this.holdTimestamp) / 1000;
      const gained = holding && this.holding && gap > 0 && gap <= MAX_HOLD_GAP ? gap : 0;
      this.holding = holding;
      this.holdTimestamp = timestamp;
      return gained;
    }
    const lanes = detector.side
      ? SIDES.map(([, index]) => [index, detector.side(points, index, this.aspect)])
      : [[0, detector.measure(points, this.aspect)]];
    let gained = 0;
    for (const [lane, state] of lanes) {
      if (state === 'prep') this.armed[lane] = true;
      if (state === 'goal' && this.armed[lane] && (timestamp - this.lastCount[lane]) / 1000 >= MIN_REP_GAP) {
        this.armed[lane] = false;
        this.lastCount[lane] = timestamp;
        gained++;
      }
    }
    return gained;
  }
}

// ── Coach demonstration poses ──
// Builds a full 33-point pose for Coach Whiskers to act out a move. The same
// poses drive the on-screen demo figure and the tests, so a move the coach
// shows is a move the counter accepts.

const ASPECT = 16 / 9;

// Taekwondo extras, each 0..1 and per side: `kick` (front kick), `side`
// (side kick), `punch` (hip chamber to centre punch) and `block` (fist up at
// the shoulder, sweeping down past the hip). `nod` drops the head for a bow.
function buildPose({
  armL = 0.1, armR = 0.1, spread = 0, squat = 0, liftL = 0, liftR = 0, lean = 0, fold = 0, nod = 0,
  kickL = 0, kickR = 0, sideL = 0, sideR = 0, punchL, punchR, blockL, blockR,
}, centerX = 0.5) {
  const points = Array.from({ length: 33 }, () => ({ x: centerX, y: 0.2, visibility: 1 }));
  const put = (index, x, y) => { points[index] = { x: centerX + x / ASPECT, y, visibility: 1 }; };
  const hipY = 0.55 + squat * 0.13;
  const shoulderY = 0.3 + squat * 0.13 + fold * 0.18 + Math.abs(lean) * 0.015;
  const shift = lean * 0.09;
  put(0, lean * 0.12, shoulderY - 0.1 + fold * 0.06 + nod * 0.08);
  for (let i = 1; i <= 10; i++) put(i, lean * 0.12 + (i <= 4 ? -0.015 : i <= 8 ? 0.015 : 0), shoulderY - 0.11 + fold * 0.06 + nod * 0.08 + (i >= 9 ? 0.02 : 0));
  const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  SIDES.forEach(([, index]) => {
    const s = index === 0 ? -1 : 1;
    const shoulder = { x: shift + s * 0.07, y: shoulderY };
    put(11 + index, shoulder.x, shoulder.y);
    const punch = index === 0 ? punchL : punchR;
    const block = index === 0 ? blockL : blockR;
    let wrist;
    let dir;
    if (punch !== undefined || block !== undefined) {
      // Fist placed directly; the elbow bends out to the side.
      wrist = punch !== undefined
        ? lerp({ x: s * 0.09, y: hipY - 0.02 }, { x: shift + s * 0.015, y: shoulderY + 0.05 }, punch)
        : lerp({ x: shift - s * 0.04, y: shoulderY - 0.02 }, { x: s * 0.13, y: hipY + 0.08 }, block);
      const elbow = lerp(shoulder, wrist, 0.5);
      put(13 + index, elbow.x + s * 0.05, elbow.y + 0.02);
      dir = { x: 0, y: 0.5 };
    } else {
      const angle = (index === 0 ? armL : armR) * (1 - fold);
      dir = { x: s * Math.sin(angle), y: Math.cos(angle) };
      put(13 + index, shoulder.x + dir.x * 0.13, shoulder.y + dir.y * 0.13);
      wrist = { x: shoulder.x + dir.x * 0.25, y: shoulder.y + dir.y * 0.25 + fold * 0.08 };
    }
    put(15 + index, wrist.x, wrist.y);
    for (const hand of [17, 19, 21]) put(hand + index, wrist.x + dir.x * 0.02, wrist.y + dir.y * 0.02);
    put(23 + index, s * 0.045, hipY);
    const kick = index === 0 ? kickL : kickR;
    const sideKick = index === 0 ? sideL : sideR;
    const lift = Math.max(index === 0 ? liftL : liftR, kick * 0.8);
    let kneeX = s * (0.05 + spread * 0.5 + squat * 0.03);
    let kneeY = 0.73 + squat * 0.01 + (hipY + 0.01 - (0.73 + squat * 0.01)) * lift;
    let ankle = lift > 0 ? { x: kneeX, y: Math.min(0.9, kneeY + 0.16 - kick * 0.24) } : { x: s * (0.05 + spread), y: 0.9 };
    if (sideKick > 0) {
      // A straight leg swinging out sideways from the hip.
      const swing = sideKick * 1.4;
      kneeX = s * (0.045 + Math.sin(swing) * 0.18);
      kneeY = hipY + Math.cos(swing) * 0.18;
      ankle = { x: s * (0.045 + Math.sin(swing) * 0.35), y: hipY + Math.cos(swing) * 0.35 };
    }
    put(25 + index, kneeX, kneeY);
    put(27 + index, ankle.x, ankle.y);
    put(29 + index, ankle.x - s * 0.005, ankle.y + 0.015);
    put(31 + index, ankle.x + s * 0.02, ankle.y + 0.02);
  });
  return points;
}

// Smooth 0→1→0 wave over one rep.
const wave = t => (1 - Math.cos(t * Math.PI * 2)) / 2;
// Smooth 0→1 rise held at 1 for holds.
const settle = t => clamp(t * 2, 0, 1);
const HOLDS = new Set(['flamingo', 'airplane', 'chairHold', 'horseStance', 'chamber']);

export const DEMO_PERIOD = Object.freeze({
  jacks: 1, squats: 1.8, miniSquats: 1.8, highKnees: 0.9, march: 1.4, punches: 1.2, reach: 1.8,
  toeTouch: 2.6, sideReach: 2.4, flamingo: 2, airplane: 2, chairHold: 2,
  frontKick: 1.6, lowKick: 1.8, sideKick: 2.2, tkdPunch: 1, highBlock: 1.6, lowBlock: 1.8,
  horseStance: 2, chamber: 2, bow: 3,
});

// The coach's pose `seconds` into demonstrating exercise `id`.
export function coachPose(id, seconds, centerX = 0.5) {
  const period = DEMO_PERIOD[id] || 1.5;
  // Holds settle into the pose once and stay there; reps loop.
  const t = HOLDS.has(id) ? clamp(seconds / period, 0, 1) : ((seconds % period) + period) % period / period;
  const w = wave(t);
  const half = t < 0.5 ? wave(t * 2) : 0;
  const otherHalf = t >= 0.5 ? wave((t - 0.5) * 2) : 0;
  switch (id) {
    case 'jacks': return buildPose({ armL: 0.15 + w * 2.65, armR: 0.15 + w * 2.65, spread: w * 0.1 }, centerX);
    case 'squats': return buildPose({ squat: w, armL: 1.5 * w, armR: 1.5 * w }, centerX);
    case 'miniSquats': return buildPose({ squat: w * 0.5, armL: 1.3 * w, armR: 1.3 * w }, centerX);
    case 'highKnees': return buildPose({ liftL: half, liftR: otherHalf, armL: 0.5 + otherHalf, armR: 0.5 + half }, centerX);
    case 'march': return buildPose({ liftL: half * 0.6, liftR: otherHalf * 0.6, armL: 0.3 + otherHalf * 0.5, armR: 0.3 + half * 0.5 }, centerX);
    case 'punches': return buildPose({ armL: 0.4 + half * 2.75, armR: 0.4 + otherHalf * 2.75 }, centerX);
    case 'reach': return buildPose({ armL: 0.1 + w * 3, armR: 0.1 + w * 3 }, centerX);
    case 'toeTouch': {
      const up = t < 0.5 ? wave(t * 2) : 0;
      const down = t >= 0.5 ? wave((t - 0.5) * 2) : 0;
      return buildPose({ armL: 0.1 + up * 3, armR: 0.1 + up * 3, fold: down }, centerX);
    }
    case 'sideReach': return buildPose({ lean: otherHalf - half, armL: 0.2 + otherHalf * 2.4, armR: 0.2 + half * 2.4 }, centerX);
    case 'flamingo': return buildPose({ liftL: settle(t) * 0.5, armL: 1.4, armR: 1.4 }, centerX);
    case 'airplane': return buildPose({ armL: 0.1 + settle(t) * 1.47, armR: 0.1 + settle(t) * 1.47 }, centerX);
    case 'chairHold': return buildPose({ squat: settle(t) * 0.8, armL: 1.5, armR: 1.5 }, centerX);
    // Taekwondo: kicks keep a guard (fists chambered at the hips).
    case 'frontKick': return buildPose({ kickL: half, kickR: otherHalf, punchL: 0, punchR: 0 }, centerX);
    case 'lowKick': return buildPose({ kickL: half * 0.55, kickR: otherHalf * 0.55, punchL: 0, punchR: 0 }, centerX);
    case 'sideKick': return buildPose({ sideL: half, sideR: otherHalf, punchL: 0, punchR: 0 }, centerX);
    case 'tkdPunch': return buildPose({ punchL: half, punchR: otherHalf, spread: 0.05, squat: 0.15 }, centerX);
    case 'highBlock': return buildPose({ armL: 0.3 + half * 2.5, armR: 0.3 + otherHalf * 2.5 }, centerX);
    case 'lowBlock': return buildPose({ blockL: half, blockR: otherHalf }, centerX);
    case 'horseStance': return buildPose({ spread: settle(t) * 0.12, squat: settle(t) * 0.5, punchL: 0, punchR: 0 }, centerX);
    case 'chamber': return buildPose({ liftL: settle(t) * 0.85, punchL: 0, punchR: 0 }, centerX);
    case 'bow': return buildPose({ fold: w * 0.35, nod: w }, centerX);
    default: return buildPose({}, centerX);
  }
}

export const STANDING_POSE = Object.freeze(buildPose({}));
