// Coach Whiskers: builds a gym-class workout for the player's age.
//
// Ages map to tiers. Each tier picks from its own pool of exercises, with
// rep counts, hold times, rest breaks and coaching tone suited to that age.
// Younger kids get short, playful sets; teens and adults get more volume;
// players 50 and older get low-impact moves with no jumping.

export const MIN_AGE = 5;
export const MAX_AGE = 110;

// `kind` is 'reps' (count repetitions) or 'hold' (count seconds held).
// `impact` marks jumping moves, which older tiers never get.
export const EXERCISES = Object.freeze({
  jacks: Object.freeze({
    name: 'Jumping Jacks', kidName: 'Star Jumps', kind: 'reps', impact: 'high',
    cue: 'Jump your feet wide and reach your hands up over your head, then jump back together.',
  }),
  squats: Object.freeze({
    name: 'Squats', kidName: 'Frog Squats', kind: 'reps', impact: 'low',
    cue: 'Feet shoulder width apart. Sit your hips down low like there is a chair behind you, then stand tall.',
  }),
  miniSquats: Object.freeze({
    name: 'Chair Squats', kidName: 'Mini Squats', kind: 'reps', impact: 'low',
    cue: 'Bend your knees a little, as if you are about to sit, then stand back up tall. Keep a chair nearby.',
  }),
  highKnees: Object.freeze({
    name: 'High Knees', kidName: 'Pony Knees', kind: 'reps', impact: 'high', sides: true,
    cue: 'Run in place and bring each knee up to hip height. Every knee counts.',
  }),
  march: Object.freeze({
    name: 'March in Place', kidName: 'Soldier March', kind: 'reps', impact: 'low', sides: true,
    cue: 'March in place, lifting each knee up in front of you. Every knee counts.',
  }),
  punches: Object.freeze({
    name: 'Sky Punches', kidName: 'Rocket Punches', kind: 'reps', impact: 'low', sides: true,
    cue: 'Punch one fist straight up over your head, bring it down, then punch with the other hand.',
  }),
  reach: Object.freeze({
    name: 'Overhead Reach', kidName: 'Touch the Sky', kind: 'reps', impact: 'low',
    cue: 'Reach both hands up high over your head, then bring them back down to your shoulders.',
  }),
  toeTouch: Object.freeze({
    name: 'Reach & Touch', kidName: 'Tall Tree, Tiny Seed', kind: 'reps', impact: 'low',
    cue: 'Reach both hands up high, then bend down and touch your knees or toes. Go only as low as feels good.',
  }),
  sideReach: Object.freeze({
    name: 'Side Stretch', kidName: 'Tick Tock Clock', kind: 'reps', impact: 'low', sides: true,
    cue: 'Lean your body to one side, come back to the middle, then lean to the other side.',
  }),
  flamingo: Object.freeze({
    name: 'Balance Hold', kidName: 'Flamingo Stand', kind: 'hold', impact: 'low',
    cue: 'Lift one foot off the floor and balance. Hold onto a chair or wall if you need to.',
  }),
  airplane: Object.freeze({
    name: 'T-Arm Hold', kidName: 'Airplane Arms', kind: 'hold', impact: 'low',
    cue: 'Stretch both arms straight out to the sides at shoulder height and hold them there.',
  }),
  chairHold: Object.freeze({
    name: 'Squat Hold', kidName: 'Invisible Chair', kind: 'hold', impact: 'low',
    cue: 'Sit down into a squat and hold it there, like you are sitting on an invisible chair.',
  }),
});

// Each tier: age range, how many main exercises to pick, rest seconds, the
// warm-up and cool-down, and a target count per exercise in its pool.
export const TIERS = Object.freeze([
  Object.freeze({
    id: 'little', label: 'Little Movers', min: 5, max: 7, main: 4, rest: 15, kidNames: true,
    warmup: 'reach', cooldown: 'airplane',
    counts: { jacks: 8, squats: 6, march: 12, punches: 10, sideReach: 6, flamingo: 8, reach: 6, airplane: 10 },
  }),
  Object.freeze({
    id: 'junior', label: 'Junior Athletes', min: 8, max: 11, main: 5, rest: 12, kidNames: true,
    warmup: 'march', cooldown: 'sideReach',
    counts: { jacks: 15, squats: 10, highKnees: 20, punches: 16, toeTouch: 8, flamingo: 15, airplane: 15, march: 16, sideReach: 8 },
  }),
  Object.freeze({
    id: 'teen', label: 'Teen Training', min: 12, max: 17, main: 6, rest: 10, kidNames: false,
    warmup: 'march', cooldown: 'sideReach',
    counts: { jacks: 25, squats: 15, highKnees: 30, punches: 24, toeTouch: 12, chairHold: 20, flamingo: 20, march: 20, sideReach: 10 },
  }),
  Object.freeze({
    id: 'adult', label: 'Adult Fitness', min: 18, max: 49, main: 6, rest: 10, kidNames: false,
    warmup: 'march', cooldown: 'sideReach',
    counts: { jacks: 30, squats: 20, highKnees: 40, punches: 30, toeTouch: 12, chairHold: 30, flamingo: 30, march: 24, sideReach: 10 },
  }),
  Object.freeze({
    id: 'active', label: 'Active Living', min: 50, max: 64, main: 5, rest: 15, kidNames: false,
    warmup: 'march', cooldown: 'sideReach',
    counts: { squats: 12, march: 30, punches: 20, reach: 12, toeTouch: 8, chairHold: 15, flamingo: 20, airplane: 20, sideReach: 10 },
  }),
  Object.freeze({
    id: 'golden', label: 'Gentle Movement', min: 65, max: MAX_AGE, main: 4, rest: 20, kidNames: false,
    warmup: 'reach', cooldown: 'sideReach',
    counts: { miniSquats: 8, march: 20, punches: 12, reach: 10, flamingo: 10, airplane: 15, sideReach: 8 },
  }),
]);

const LINES = Object.freeze({
  little: {
    intro: `Hi friend! I'm Coach Whiskers. Let's play gym class! Are you ready to wiggle and jump?`,
    praise: ['Wow, you did it!', 'Super star!', 'Purr-fect!', 'You are so strong!', 'High five!'],
    nudge: 'You can do it! Keep going!',
    timeout: 'Great try! Let’s do something new.',
    rest: 'Shake out your arms and take a big breath.',
    done: 'Gym class is over! You were amazing today!',
  },
  junior: {
    intro: `Hey there, Coach Whiskers here! Today's gym class is going to be awesome. Let's warm up!`,
    praise: ['Awesome job!', 'Nailed it!', 'You’re on fire!', 'Way to go!', 'Purr-fect form!'],
    nudge: 'Keep it up, almost there!',
    timeout: 'Good effort! On to the next one.',
    rest: 'Grab some water and catch your breath.',
    done: 'That’s the bell! Great work in gym class today.',
  },
  teen: {
    intro: `What's up? Coach Whiskers here. Let's get after it.`,
    praise: ['Strong set.', 'Clean work.', 'Nice, keep that energy.', 'That’s how it’s done.', 'Locked in.'],
    nudge: 'Push through, you’ve got this.',
    timeout: 'Solid effort. Moving on.',
    rest: 'Shake it out. Breathe.',
    done: 'Workout complete. Hydrate and stretch, you earned it.',
  },
  adult: {
    intro: `Welcome. I'm Coach Whiskers. Let's get a good sweat going.`,
    praise: ['Great set.', 'Excellent work.', 'Strong finish.', 'Keep that pace.', 'Well done.'],
    nudge: 'Stay with it. Finish strong.',
    timeout: 'Good effort. Let’s move on.',
    rest: 'Recover. Slow, deep breaths.',
    done: 'Workout complete. Nice job showing up today.',
  },
  active: {
    intro: `Hello. I'm Coach Whiskers. Today is all low impact. Move at your own pace.`,
    praise: ['Very nice.', 'Great work.', 'Lovely and steady.', 'Well done.', 'Excellent control.'],
    nudge: 'Nice and steady. You’re doing great.',
    timeout: 'Good work. Let’s try the next one.',
    rest: 'Relax your shoulders and breathe.',
    done: 'All finished. Thank you for moving with me today.',
  },
  golden: {
    intro: `Hello. I'm Coach Whiskers. We'll take it gently today. Keep a sturdy chair close by.`,
    praise: ['Wonderful.', 'Very well done.', 'Beautifully steady.', 'Lovely work.', 'That was great.'],
    nudge: 'Take your time. Every movement counts.',
    timeout: 'That was lovely. Let’s move on.',
    rest: 'Rest as long as you need. Breathe slowly.',
    done: 'Class is finished. You did wonderfully today.',
  },
});

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function normalizeAge(age) {
  const value = Math.round(Number(age));
  return Number.isFinite(value) ? clamp(value, MIN_AGE, MAX_AGE) : 10;
}

export function tierForAge(age) {
  const value = normalizeAge(age);
  return TIERS.find(tier => value >= tier.min && value <= tier.max);
}

export function exerciseName(id, tier) {
  const exercise = EXERCISES[id];
  return tier.kidNames ? exercise.kidName : exercise.name;
}

export function coachLines(tier) {
  return LINES[tier.id];
}

// Small seeded RNG so a workout can be regenerated exactly in tests.
export function seededRandom(seed) {
  let state = (Number(seed) >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, random) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// ---------------------------------------------------------------------------
// Educator controls. An educator saves these on the Educator Dashboard and
// they apply to the Gym Class of every one of their students. The server
// stores them through cleanCoachSettings, so the page and the server agree on
// what is allowed.

export const INTENSITIES = Object.freeze({
  light: Object.freeze({ label: 'Lighter', factor: 0.7 }),
  standard: Object.freeze({ label: 'Standard', factor: 1 }),
  challenge: Object.freeze({ label: 'Challenge', factor: 1.25 }),
});
export const MIN_REST = 5;
export const MAX_REST = 60;
export const MAX_MESSAGE = 200;
// With fewer than this many low-impact moves allowed, older tiers could not
// build a class.
export const MIN_ALLOWED = 3;

export const DEFAULT_COACH_SETTINGS = Object.freeze({
  ageGroup: 'student', // 'student': each player types their age; or a tier id
  intensity: 'standard',
  rest: null,          // seconds between exercises; null keeps the tier's own
  lowImpact: false,    // true: no jumping for anyone
  excluded: Object.freeze([]),
  allowSkip: true,
  message: '',         // spoken by the coach at the start of class
});

const isLowImpact = id => EXERCISES[id].impact === 'low';

// Returns clean settings, or throws an Error whose message is a short code.
export function cleanCoachSettings(input) {
  const raw = input && typeof input === 'object' ? input : {};
  const out = { ...DEFAULT_COACH_SETTINGS, excluded: [] };
  if (raw.ageGroup !== undefined) {
    if (raw.ageGroup !== 'student' && !TIERS.some(tier => tier.id === raw.ageGroup)) throw new Error('age_group_invalid');
    out.ageGroup = raw.ageGroup;
  }
  if (raw.intensity !== undefined) {
    if (!Object.hasOwn(INTENSITIES, raw.intensity)) throw new Error('intensity_invalid');
    out.intensity = raw.intensity;
  }
  if (raw.rest !== undefined && raw.rest !== null && raw.rest !== '') {
    const rest = Number(raw.rest);
    if (!Number.isInteger(rest) || rest < MIN_REST || rest > MAX_REST) throw new Error('rest_invalid');
    out.rest = rest;
  }
  out.lowImpact = raw.lowImpact === true;
  out.allowSkip = raw.allowSkip !== false;
  if (raw.excluded !== undefined) {
    if (!Array.isArray(raw.excluded)) throw new Error('excluded_invalid');
    for (const id of raw.excluded) {
      if (typeof id !== 'string' || !Object.hasOwn(EXERCISES, id)) throw new Error('excluded_invalid');
    }
    out.excluded = Object.keys(EXERCISES).filter(id => raw.excluded.includes(id));
  }
  const lowLeft = Object.keys(EXERCISES).filter(id => isLowImpact(id) && !out.excluded.includes(id));
  if (lowLeft.length < MIN_ALLOWED) throw new Error('too_few_exercises');
  if (raw.message !== undefined && raw.message !== null) {
    if (typeof raw.message !== 'string') throw new Error('message_invalid');
    out.message = raw.message.replace(/\s+/g, ' ').trim().slice(0, MAX_MESSAGE);
  }
  return out;
}

// Settings read back from storage or the network: anything broken falls back
// to the defaults instead of breaking the class.
export function readCoachSettings(input) {
  try { return cleanCoachSettings(input); }
  catch { return cleanCoachSettings({}); }
}

// The tier a player gets: the educator's fixed age group, or their own age.
export function tierFor(age, settings = DEFAULT_COACH_SETTINGS) {
  const fixed = TIERS.find(tier => tier.id === settings.ageGroup);
  return fixed || tierForAge(age);
}

// A tier's target for a move it does not normally use: borrowed from the
// nearest tier that does, so an educator's picks still get sensible counts.
function baseCount(tier, id) {
  if (tier.counts[id]) return tier.counts[id];
  const at = TIERS.indexOf(tier);
  const near = TIERS.map((t, i) => ({ t, d: Math.abs(i - at) }))
    .filter(({ t }) => t.counts[id])
    .sort((a, b) => a.d - b.d)[0];
  return near ? near.t.counts[id] : 10;
}

// Warm-up and cool-down fallbacks when the tier's own are not allowed.
const WARMUP_ORDER = ['march', 'reach', 'punches', 'sideReach', 'airplane', 'toeTouch', 'squats', 'miniSquats', 'flamingo', 'chairHold', 'jacks', 'highKnees'];
const COOLDOWN_ORDER = ['sideReach', 'airplane', 'reach', 'toeTouch', 'flamingo', 'march', 'punches', 'miniSquats', 'squats', 'chairHold', 'jacks', 'highKnees'];

// Builds a workout: warm-up, a shuffled main set, then a cool-down. Rep
// targets vary a little between workouts, but stay even for two-sided moves
// and round to friendly numbers. Educator settings narrow the moves, scale
// the targets and can fix the age group and rest time.
export function generateWorkout(age, seed = Date.now(), settingsInput = DEFAULT_COACH_SETTINGS) {
  const settings = readCoachSettings(settingsInput);
  const tier = tierFor(age, settings);
  const random = seededRandom(seed);
  // Players 50 and older never jump, whatever the settings say.
  const lowOnly = settings.lowImpact || tier.id === 'active' || tier.id === 'golden';
  const allowed = id => !settings.excluded.includes(id) && (!lowOnly || isLowImpact(id));
  let candidates = Object.keys(tier.counts).filter(allowed);
  // If the educator ruled out most of this tier's moves, borrow other allowed
  // moves so the class still has a warm-up, a main set and a cool-down.
  if (candidates.length < MIN_ALLOWED) {
    candidates = [...candidates, ...Object.keys(EXERCISES).filter(id => allowed(id) && !candidates.includes(id))];
  }
  const warmup = allowed(tier.warmup) ? tier.warmup : WARMUP_ORDER.find(id => candidates.includes(id));
  const cooldown = allowed(tier.cooldown) && tier.cooldown !== warmup
    ? tier.cooldown
    : COOLDOWN_ORDER.find(id => candidates.includes(id) && id !== warmup);
  const pool = candidates.filter(id => id !== warmup && id !== cooldown);
  const main = shuffle(pool, random).slice(0, tier.main);
  // Never put two similar moves back to back (e.g. squats then squat hold).
  const family = id => ({ squats: 'squat', miniSquats: 'squat', chairHold: 'squat', highKnees: 'knees', march: 'knees' })[id] || id;
  for (let i = 1; i < main.length; i++) {
    if (family(main[i]) !== family(main[i - 1])) continue;
    const swap = main.findIndex((id, j) => j > i && family(id) !== family(main[i - 1]));
    if (swap > 0) [main[i], main[swap]] = [main[swap], main[i]];
  }
  const intensity = INTENSITIES[settings.intensity].factor;
  const build = (id, role) => {
    const exercise = EXERCISES[id];
    const base = baseCount(tier, id) * intensity;
    const factor = role === 'main' ? 0.85 + random() * 0.3 : 1;
    let target = Math.max(2, Math.round(base * factor));
    if (exercise.kind === 'hold') target = Math.max(5, Math.round(target / 5) * 5);
    else if (exercise.sides) target = Math.max(2, Math.round(target / 2) * 2);
    return { id, role, kind: exercise.kind, name: exerciseName(id, tier), cue: exercise.cue, target };
  };
  const steps = [build(warmup, 'warmup'), ...main.map(id => build(id, 'main')), build(cooldown, 'cooldown')];
  const rest = settings.rest ?? tier.rest;
  const seconds = steps.reduce((sum, step) => sum + (step.kind === 'hold' ? step.target : step.target * 1.6) + 6, 0)
    + rest * (steps.length - 1);
  return { age: normalizeAge(age), tier, rest, settings, steps, minutes: Math.max(1, Math.round(seconds / 60)) };
}

// Gives each exercise enough time to finish, with the clock frozen whenever
// the player is out of view. Running out moves the class on with partial credit.
export function stepTimeLimit(step, tier) {
  const slow = tier.id === 'golden' || tier.id === 'little' ? 1.4 : 1;
  return step.kind === 'hold' ? step.target + 25 : Math.round(20 + step.target * 3 * slow);
}

// 10 points per rep or second held, with a bonus for each finished exercise.
export function scoreWorkout(results) {
  let points = 0;
  let done = 0;
  let total = 0;
  for (const result of results) {
    const progress = Math.min(result.progress, result.target);
    points += Math.round(progress) * 10 + (progress >= result.target ? 50 : 0);
    done += progress;
    total += result.target;
  }
  const percent = total ? Math.round(done / total * 100) : 0;
  const stars = percent >= 90 ? 3 : percent >= 60 ? 2 : percent > 0 ? 1 : 0;
  const grade = percent >= 95 ? 'A+' : percent >= 85 ? 'A' : percent >= 70 ? 'B' : percent >= 50 ? 'C' : percent > 0 ? 'D' : '—';
  return { points, percent, stars, grade, completed: results.filter(r => r.progress >= r.target).length };
}
