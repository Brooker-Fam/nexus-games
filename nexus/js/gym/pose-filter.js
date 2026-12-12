// Cleans up raw pose landmarks before they reach the rep counters.
//
// MediaPipe's per-frame output jitters, and a joint can drop out for a frame or
// two when it blurs or crosses the body. Both used to cost reps: jitter
// flickered detectors between states, and a single lost frame reset the
// counter. This filter:
//   - smooths each joint with a One Euro filter (steady when still, quick to
//     follow fast moves such as kicks and punches);
//   - smooths visibility, so one low-confidence frame does not hide a joint;
//   - keeps a joint's last confident position for a short grace period when it
//     briefly drops out, instead of losing it at once.

const MIN_CUTOFF = 1.6; // Hz: lower = smoother at rest
const BETA = 0.6; // how fast the cutoff rises with speed
const D_CUTOFF = 1.0;
const VISIBILITY_RISE = 0.6; // share of the new visibility taken per frame when it rises
const VISIBILITY_FALL = 0.3; // and when it falls
const CONFIDENT = 0.5;
const GRACE_MS = 280; // how long a dropped joint keeps its last good position
const RESET_GAP_MS = 600; // a longer gap between frames starts over

const alpha = (cutoff, dt) => {
  const tau = 1 / (2 * Math.PI * cutoff);
  return 1 / (1 + tau / dt);
};

class OneEuro {
  constructor() {
    this.value = null;
    this.speed = 0;
  }

  filter(value, dt) {
    if (this.value === null || !(dt > 0)) {
      this.value = value;
      this.speed = 0;
      return value;
    }
    const speed = (value - this.value) / dt;
    this.speed += alpha(D_CUTOFF, dt) * (speed - this.speed);
    const cutoff = MIN_CUTOFF + BETA * Math.abs(this.speed);
    this.value += alpha(cutoff, dt) * (value - this.value);
    return this.value;
  }
}

export function createPoseFilter() {
  let joints = [];
  let lastTimestamp = null;

  function reset() {
    joints = [];
    lastTimestamp = null;
  }

  // Takes one frame of landmarks and its timestamp in ms; returns filtered
  // landmarks of the same shape.
  function apply(points, timestamp) {
    if (!points?.length) return points;
    const gap = lastTimestamp === null ? Infinity : timestamp - lastTimestamp;
    if (!(gap > 0) || gap > RESET_GAP_MS) reset();
    const dt = lastTimestamp === null ? 0 : gap / 1000;
    lastTimestamp = timestamp;

    return points.map((point, index) => {
      const joint = joints[index] ||= { x: new OneEuro(), y: new OneEuro(), visibility: null, good: null, goodAt: -Infinity };
      const raw = Number.isFinite(point.visibility) ? point.visibility : 0;
      const usable = Number.isFinite(point.x) && Number.isFinite(point.y);

      const previous = joint.visibility ?? raw;
      const rate = raw > previous ? VISIBILITY_RISE : VISIBILITY_FALL;
      joint.visibility = previous + (raw - previous) * rate;

      if (usable && raw >= CONFIDENT * 0.6) {
        const x = joint.x.filter(point.x, dt);
        const y = joint.y.filter(point.y, dt);
        if (raw >= CONFIDENT) {
          joint.good = { x, y, visibility: joint.visibility };
          joint.goodAt = timestamp;
        }
        return { ...point, x, y, visibility: joint.visibility };
      }

      // Dropped out: hold the last confident position briefly.
      if (joint.good && timestamp - joint.goodAt <= GRACE_MS) {
        return { ...point, x: joint.good.x, y: joint.good.y, visibility: Math.max(joint.visibility, joint.good.visibility) };
      }
      return { ...point, visibility: joint.visibility };
    });
  }

  return { apply, reset };
}
