// Coach Whiskers: builds a gym-class workout for the player's age.
//
// Ages map to tiers. Each tier picks from its own pool of exercises, with
// rep counts, hold times, rest breaks and coaching tone suited to that age.
// Younger kids get short, playful sets; teens and adults get more volume;
// players 50 and older get low-impact moves with no jumping.
//
// Two class styles share the tiers: the regular gym workout and a
// taekwondo class (kicks, punches, blocks and stances, ending with a bow).
// Players 50 and older get low front kicks instead of high and side kicks.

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
  // ── Taekwondo ──
  frontKick: Object.freeze({
    name: 'Front Kick (Ap Chagi)', kidName: 'Tiger Front Kick', kind: 'reps', impact: 'low', style: 'taekwondo', sides: true, kick: 'high',
    cue: 'Lift your knee, snap your foot out in front of you up to hip height, then set it down. Switch legs each kick.',
  }),
  lowKick: Object.freeze({
    name: 'Low Front Kick', kidName: 'Low Front Kick', kind: 'reps', impact: 'low', style: 'taekwondo', sides: true,
    cue: 'Hold a chair if you like. Lift your knee and push your foot forward to knee height, then set it down. Switch legs.',
  }),
  sideKick: Object.freeze({
    name: 'Side Kick (Yeop Chagi)', kidName: 'Crab Side Kick', kind: 'reps', impact: 'low', style: 'taekwondo', sides: true, kick: 'high',
    cue: 'Push your foot straight out to the side, heel first, as high as your hip, then bring it back. Switch sides.',
  }),
  tkdPunch: Object.freeze({
    name: 'Middle Punch (Jireugi)', kidName: 'Power Punch', kind: 'reps', impact: 'low', style: 'taekwondo', sides: true,
    cue: 'Start with fists at your hips. Punch one fist straight out in front of your chest, and pull it back as the other one punches.',
  }),
  highBlock: Object.freeze({
    name: 'High Block (Olgul Makki)', kidName: 'Umbrella Block', kind: 'reps', impact: 'low', style: 'taekwondo', sides: true,
    cue: 'Sweep one forearm up above your forehead to block, bring it down, then block with the other arm.',
  }),
  lowBlock: Object.freeze({
    name: 'Low Block (Arae Makki)', kidName: 'Sweep Block', kind: 'reps', impact: 'low', style: 'taekwondo', sides: true,
    cue: 'Bring one fist up by your shoulder, then sweep it down and out past your hip to block low. Switch arms.',
  }),
  horseStance: Object.freeze({
    name: 'Horse Stance (Juchum Seogi)', kidName: 'Horse Riding Stance', kind: 'hold', impact: 'low', style: 'taekwondo',
    cue: 'Step your feet wide, toes forward. Bend your knees like you are riding a horse and keep your back straight.',
  }),
  chamber: Object.freeze({
    name: 'Kick Chamber Hold', kidName: 'Crane Stance', kind: 'hold', impact: 'low', style: 'taekwondo',
    cue: 'Lift one knee up high in front of you, ready to kick, and balance there. Hold a chair or wall if you need to.',
  }),
  bow: Object.freeze({
    name: 'Bow (Kyungrye)', kidName: 'Respect Bow', kind: 'reps', impact: 'low', style: 'taekwondo',
    cue: 'Stand tall, feet together, hands at your sides. Bow forward from your waist, then stand back up.',
  }),
});

export const STYLES = Object.freeze({
  fitness: 'Gym workout',
  taekwondo: 'Taekwondo',
});

// Taekwondo plans per tier: warm-up, cool-down and a target count per move.
export const TAEKWONDO = Object.freeze({
  little: Object.freeze({ warmup: 'march', cooldown: 'bow',
    counts: { march: 16, tkdPunch: 14, highBlock: 8, lowBlock: 8, frontKick: 8, horseStance: 15, chamber: 10, bow: 2 } }),
  junior: Object.freeze({ warmup: 'march', cooldown: 'bow',
    counts: { march: 22, tkdPunch: 22, highBlock: 14, lowBlock: 14, frontKick: 14, sideKick: 10, horseStance: 20, chamber: 15, bow: 3 } }),
  teen: Object.freeze({ warmup: 'march', cooldown: 'bow',
    counts: { march: 28, tkdPunch: 32, highBlock: 18, lowBlock: 18, frontKick: 22, sideKick: 16, horseStance: 35, chamber: 20, bow: 3 } }),
  adult: Object.freeze({ warmup: 'march', cooldown: 'bow',
    counts: { march: 32, tkdPunch: 40, highBlock: 22, lowBlock: 22, frontKick: 28, sideKick: 22, horseStance: 40, chamber: 25, bow: 3 } }),
  active: Object.freeze({ warmup: 'march', cooldown: 'bow',
    counts: { march: 32, tkdPunch: 28, highBlock: 16, lowBlock: 16, lowKick: 14, horseStance: 20, flamingo: 20, bow: 2 } }),
  golden: Object.freeze({ warmup: 'reach', cooldown: 'bow',
    counts: { reach: 14, tkdPunch: 16, highBlock: 10, lowBlock: 10, lowKick: 8, flamingo: 15, bow: 2 } }),
});

// Each tier: age range, how many main exercises to pick, rest seconds, the
// warm-up and cool-down, and a target count per exercise in its pool.
export const TIERS = Object.freeze([
  Object.freeze({
    id: 'little', label: 'Little Movers', min: 5, max: 7, main: 5, rest: 10, kidNames: true,
    warmup: 'reach', cooldown: 'airplane',
    counts: { jacks: 11, squats: 8, march: 16, punches: 14, sideReach: 8, flamingo: 10, reach: 8, airplane: 15 },
  }),
  Object.freeze({
    id: 'junior', label: 'Junior Athletes', min: 8, max: 11, main: 6, rest: 8, kidNames: true,
    warmup: 'march', cooldown: 'sideReach',
    counts: { jacks: 20, squats: 14, highKnees: 28, punches: 22, toeTouch: 11, flamingo: 20, airplane: 20, march: 22, sideReach: 10 },
  }),
  Object.freeze({
    id: 'teen', label: 'Teen Training', min: 12, max: 17, main: 7, rest: 6, kidNames: false,
    warmup: 'march', cooldown: 'sideReach',
    counts: { jacks: 34, squats: 20, highKnees: 40, punches: 32, toeTouch: 16, chairHold: 25, flamingo: 25, march: 28, sideReach: 14 },
  }),
  Object.freeze({
    id: 'adult', label: 'Adult Fitness', min: 18, max: 49, main: 7, rest: 6, kidNames: false,
    warmup: 'march', cooldown: 'sideReach',
    counts: { jacks: 40, squats: 27, highKnees: 54, punches: 40, toeTouch: 16, chairHold: 40, flamingo: 40, march: 32, sideReach: 14 },
  }),
  Object.freeze({
    id: 'active', label: 'Active Living', min: 50, max: 64, main: 6, rest: 10, kidNames: false,
    warmup: 'march', cooldown: 'sideReach',
    counts: { squats: 16, march: 40, punches: 28, reach: 16, toeTouch: 11, chairHold: 20, flamingo: 25, airplane: 25, sideReach: 14 },
  }),
  Object.freeze({
    id: 'golden', label: 'Gentle Movement', min: 65, max: MAX_AGE, main: 5, rest: 15, kidNames: false,
    warmup: 'reach', cooldown: 'sideReach',
    counts: { miniSquats: 11, march: 28, punches: 16, reach: 14, flamingo: 15, airplane: 20, sideReach: 10 },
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

// Taekwondo class lines replace the intro and closing, and add a few cheers.
const TAEKWONDO_LINES = Object.freeze({
  little: {
    intro: `Hi friend! I'm Coach Whiskers, and today we're learning taekwondo! Let's bow, kick and punch like a tiger!`,
    praise: ['Hi-yah! Great job!', 'Tiger power!', 'You are a little black belt!'],
    done: 'Bow to your coach! Taekwondo class is over. You were amazing!',
  },
  junior: {
    intro: `Hey there, Coach Whiskers here! Today we're doing taekwondo: kicks, punches and blocks. Let's warm up!`,
    praise: ['Hi-yah! Awesome kick!', 'Black belt moves!', 'Sharp and strong!'],
    done: 'Great class! Remember: courtesy, self-control and never give up.',
  },
  teen: {
    intro: `What's up? Coach Whiskers here. Taekwondo today. Snap those kicks and keep your guard up.`,
    praise: ['Sharp technique.', 'Strong stance.', 'Good snap on that.'],
    done: 'Class complete. Good discipline today. Stretch those hips.',
  },
  adult: {
    intro: `Welcome. I'm Coach Whiskers. Today is a taekwondo class: kicks, punches, blocks and stances.`,
    praise: ['Clean technique.', 'Strong stance.', 'Good power.'],
    done: 'Class complete. Bow out, and stretch your hips and hamstrings.',
  },
  active: {
    intro: `Hello. I'm Coach Whiskers. Today is a gentle taekwondo class, with low kicks only. Keep a chair close by.`,
    praise: ['Good control.', 'Nice, steady technique.', 'Strong stance.'],
    done: 'All finished. Thank you for training with me today.',
  },
  golden: {
    intro: `Hello. I'm Coach Whiskers. We'll try some gentle taekwondo today: punches, blocks and small kicks. Keep a sturdy chair close by.`,
    praise: ['Lovely technique.', 'Very well done.', 'Beautifully controlled.'],
    done: 'Class is finished. Let us bow. You did wonderfully today.',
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

export function normalizeStyle(style) {
  return Object.hasOwn(STYLES, style) ? style : 'fitness';
}

export function coachLines(tier, style = 'fitness') {
  const base = LINES[tier.id];
  if (normalizeStyle(style) !== 'taekwondo') return base;
  const extra = TAEKWONDO_LINES[tier.id];
  return { ...base, intro: extra.intro, done: extra.done, praise: [...base.praise, ...extra.praise] };
}

// The warm-up, cool-down and move pool a tier uses for a class style.
export function classPlan(tier, style = 'fitness') {
  return normalizeStyle(style) === 'taekwondo' ? TAEKWONDO[tier.id] : tier;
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
  // Counted without the taekwondo-only moves, which the gym workout never
  // uses; the taekwondo class can borrow these when its own are excluded.
  const lowLeft = Object.keys(EXERCISES).filter(id => isLowImpact(id) && EXERCISES[id].style !== 'taekwondo' && !out.excluded.includes(id));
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
// The class's own style is searched first, then the other one.
function baseCount(tier, id, style = 'fitness') {
  const at = TIERS.indexOf(tier);
  for (const kind of [style, ...Object.keys(STYLES).filter(other => other !== style)]) {
    const near = TIERS.map((t, i) => ({ counts: classPlan(t, kind).counts, d: Math.abs(i - at) }))
      .filter(({ counts }) => counts[id])
      .sort((a, b) => a.d - b.d)[0];
    if (near) return near.counts[id];
  }
  return 10;
}

// Warm-up and cool-down fallbacks when the tier's own are not allowed.
// Taekwondo moves come last; the gym workout never uses them.
const TAEKWONDO_ORDER = ['tkdPunch', 'highBlock', 'lowBlock', 'horseStance', 'chamber', 'lowKick', 'frontKick', 'sideKick', 'bow'];
const WARMUP_ORDER = ['march', 'reach', 'punches', 'sideReach', 'airplane', 'toeTouch', 'squats', 'miniSquats', 'flamingo', 'chairHold', 'jacks', 'highKnees', ...TAEKWONDO_ORDER];
const COOLDOWN_ORDER = ['sideReach', 'airplane', 'reach', 'toeTouch', 'flamingo', 'march', 'punches', 'miniSquats', 'squats', 'chairHold', 'jacks', 'highKnees', ...TAEKWONDO_ORDER];

// Builds a workout: warm-up, a shuffled main set, then a cool-down. Rep
// targets vary a little between workouts, but stay even for two-sided moves
// and round to friendly numbers. Educator settings narrow the moves, scale
// the targets and can fix the age group and rest time. `style` picks the gym
// workout or the taekwondo class.
export function generateWorkout(age, seed = Date.now(), settingsInput = DEFAULT_COACH_SETTINGS, styleInput = 'fitness') {
  const settings = readCoachSettings(settingsInput);
  const style = normalizeStyle(styleInput);
  const tier = tierFor(age, settings);
  const plan = classPlan(tier, style);
  const random = seededRandom(seed);
  // Players 50 and older never jump or kick high, whatever the settings say.
  const older = tier.id === 'active' || tier.id === 'golden';
  const lowOnly = settings.lowImpact || older;
  const allowed = id => !settings.excluded.includes(id) && (!lowOnly || isLowImpact(id))
    && !(older && EXERCISES[id].kick === 'high')
    && (style === 'taekwondo' || EXERCISES[id].style !== 'taekwondo');
  let candidates = Object.keys(plan.counts).filter(allowed);
  // If the educator ruled out most of this class's moves, borrow other allowed
  // moves (the class's own style first) so the class still has a warm-up, a
  // main set and a cool-down.
  if (candidates.length < MIN_ALLOWED) {
    const own = id => (EXERCISES[id].style || 'fitness') === style ? 0 : 1;
    const extra = Object.keys(EXERCISES).filter(id => allowed(id) && !candidates.includes(id));
    candidates = [...candidates, ...extra.sort((a, b) => own(a) - own(b))];
  }
  const warmup = allowed(plan.warmup) ? plan.warmup : WARMUP_ORDER.find(id => candidates.includes(id));
  const cooldownOrder = style === 'taekwondo' ? ['bow', ...COOLDOWN_ORDER] : COOLDOWN_ORDER;
  const cooldown = allowed(plan.cooldown) && plan.cooldown !== warmup
    ? plan.cooldown
    : cooldownOrder.find(id => candidates.includes(id) && id !== warmup);
  const pool = candidates.filter(id => id !== warmup && id !== cooldown);
  const main = shuffle(pool, random).slice(0, tier.main);
  // Never put two similar moves back to back (e.g. squats then squat hold).
  const family = id => ({
    squats: 'squat', miniSquats: 'squat', chairHold: 'squat', highKnees: 'knees', march: 'knees',
    frontKick: 'kick', lowKick: 'kick', sideKick: 'kick', chamber: 'kick', highBlock: 'block', lowBlock: 'block',
  })[id] || id;
  // The main set is at most a handful of moves, so search the orderings
  // (starting with the shuffled one) for the first that keeps them apart.
  const spaced = order => order.every((id, i) => i === 0 || family(id) !== family(order[i - 1]));
  const arrange = (placed, rest) => {
    if (!rest.length) return spaced(placed) ? placed : null;
    for (let i = 0; i < rest.length; i++) {
      const next = [...placed, rest[i]];
      if (next.length > 1 && family(next.at(-1)) === family(next.at(-2))) continue;
      const found = arrange(next, rest.filter((_, j) => j !== i));
      if (found) return found;
    }
    return null;
  };
  const ordered = arrange([], main);
  if (ordered) main.splice(0, main.length, ...ordered);
  const intensity = INTENSITIES[settings.intensity].factor;
  const build = (id, role) => {
    const exercise = EXERCISES[id];
    const base = baseCount(tier, id, style) * intensity;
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
  return { age: normalizeAge(age), tier, style, rest, settings, steps, minutes: Math.max(1, Math.round(seconds / 60)) };
}

// Gives each exercise enough time to finish, with the clock frozen whenever
// the player is out of view. Running out moves the class on with partial credit.
export function stepTimeLimit(step, tier) {
  const slow = tier.id === 'golden' || tier.id === 'little' ? 1.4 : 1;
  return step.kind === 'hold' ? step.target + 15 : Math.round(15 + step.target * 2.4 * slow);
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
  const stars = percent >= 95 ? 3 : percent >= 75 ? 2 : percent > 0 ? 1 : 0;
  const grade = percent >= 98 ? 'A+' : percent >= 90 ? 'A' : percent >= 80 ? 'B' : percent >= 65 ? 'C' : percent > 0 ? 'D' : '—';
  return { points, percent, stars, grade, completed: results.filter(r => r.progress >= r.target).length };
}
