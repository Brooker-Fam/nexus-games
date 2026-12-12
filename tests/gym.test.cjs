const assert = require('node:assert/strict');
const test = require('node:test');

const coach = import('../nexus/js/gym/coach.js');
const moves = import('../nexus/js/gym/moves.js');

// Feeds the coach's demonstration of a move to a counter at 24 fps.
function run(counter, poseAt, seconds) {
  let total = 0;
  for (let ms = 0; ms <= seconds * 1000; ms += 1000 / 24) total += counter.update(poseAt(ms / 1000), ms);
  return total;
}

test('ages map to tiers, and out-of-range ages are clamped', async () => {
  const { tierForAge, normalizeAge } = await coach;
  assert.equal(tierForAge(5).id, 'little');
  assert.equal(tierForAge(7).id, 'little');
  assert.equal(tierForAge(8).id, 'junior');
  assert.equal(tierForAge(14).id, 'teen');
  assert.equal(tierForAge(30).id, 'adult');
  assert.equal(tierForAge(55).id, 'active');
  assert.equal(tierForAge(80).id, 'golden');
  assert.equal(tierForAge(2).id, 'little');
  assert.equal(tierForAge(500).id, 'golden');
  assert.equal(normalizeAge('abc'), 10);
  assert.equal(normalizeAge(12.6), 13);
});

test('workouts have a warm-up, a varied main set and a cool-down', async () => {
  const { generateWorkout, TIERS, EXERCISES } = await coach;
  for (const tier of TIERS) {
    const workout = generateWorkout(tier.min, 42);
    assert.equal(workout.tier, tier);
    assert.equal(workout.steps.length, tier.main + 2);
    assert.equal(workout.steps[0].role, 'warmup');
    assert.equal(workout.steps.at(-1).role, 'cooldown');
    const ids = workout.steps.map(step => step.id);
    assert.equal(new Set(ids).size, ids.length, `${tier.id} repeats an exercise`);
    for (const step of workout.steps) {
      assert.ok(tier.counts[step.id], `${step.id} is not in the ${tier.id} pool`);
      assert.ok(step.target >= 2);
      if (EXERCISES[step.id].sides) assert.equal(step.target % 2, 0);
      if (step.kind === 'hold') assert.equal(step.target % 5, 0);
    }
    assert.ok(workout.minutes >= 1);
  }
});

test('players 50 and older never get jumping exercises', async () => {
  const { generateWorkout, EXERCISES } = await coach;
  for (const age of [50, 64, 65, 90]) {
    for (let seed = 1; seed <= 40; seed++) {
      for (const step of generateWorkout(age, seed).steps) {
        assert.equal(EXERCISES[step.id].impact, 'low', `${step.id} for age ${age}`);
      }
    }
  }
});

test('older kids and adults get more volume than little kids', async () => {
  const { generateWorkout } = await coach;
  const volume = age => generateWorkout(age, 7).steps.reduce((sum, step) => sum + step.target, 0);
  assert.ok(volume(6) < volume(10));
  assert.ok(volume(10) < volume(25));
  assert.ok(volume(80) < volume(25));
});

test('kids see playful exercise names, adults see standard ones', async () => {
  const { generateWorkout, EXERCISES } = await coach;
  const kid = generateWorkout(6, 3).steps[0];
  const adult = generateWorkout(30, 3).steps[0];
  assert.equal(kid.name, EXERCISES[kid.id].kidName);
  assert.equal(adult.name, EXERCISES[adult.id].name);
});

test('same seed gives the same workout; different seeds vary', async () => {
  const { generateWorkout } = await coach;
  const ids = seed => generateWorkout(30, seed).steps.map(step => `${step.id}:${step.target}`).join();
  assert.equal(ids(9), ids(9));
  const variety = new Set(Array.from({ length: 12 }, (_, i) => ids(i + 1)));
  assert.ok(variety.size > 6);
});

test('taekwondo classes warm up, train from the taekwondo pool and end with a bow', async () => {
  const { generateWorkout, TIERS, TAEKWONDO, EXERCISES } = await coach;
  for (const tier of TIERS) {
    const plan = TAEKWONDO[tier.id];
    for (let seed = 1; seed <= 20; seed++) {
      const workout = generateWorkout(tier.min, seed, undefined, 'taekwondo');
      assert.equal(workout.style, 'taekwondo');
      assert.equal(workout.steps.length, tier.main + 2);
      assert.equal(workout.steps[0].id, plan.warmup);
      assert.equal(workout.steps.at(-1).id, 'bow');
      const ids = workout.steps.map(step => step.id);
      assert.equal(new Set(ids).size, ids.length, `${tier.id} repeats a move`);
      for (const step of workout.steps) {
        assert.ok(plan.counts[step.id], `${step.id} is not in the ${tier.id} taekwondo pool`);
        assert.equal(EXERCISES[step.id].impact, 'low');
        if (EXERCISES[step.id].sides) assert.equal(step.target % 2, 0);
      }
      const kicks = ids.filter(id => ['frontKick', 'lowKick', 'sideKick', 'chamber'].includes(id));
      for (let i = 1; i < ids.length; i++) {
        assert.ok(!(kicks.includes(ids[i]) && kicks.includes(ids[i - 1])), `${tier.id} has two kicks in a row`);
      }
    }
  }
});

test('players 50 and older only get low kicks in taekwondo', async () => {
  const { generateWorkout, EXERCISES } = await coach;
  for (const age of [50, 64, 65, 90]) {
    for (let seed = 1; seed <= 40; seed++) {
      for (const step of generateWorkout(age, seed, undefined, 'taekwondo').steps) {
        assert.notEqual(EXERCISES[step.id].kick, 'high', `${step.id} for age ${age}`);
      }
    }
  }
  const adultIds = new Set(Array.from({ length: 40 }, (_, seed) => generateWorkout(30, seed + 1, undefined, 'taekwondo').steps.map(s => s.id)).flat());
  assert.ok(adultIds.has('frontKick') && adultIds.has('sideKick'));
});

test('the class style defaults to the gym workout and changes the coach lines', async () => {
  const { generateWorkout, coachLines, normalizeStyle, tierForAge } = await coach;
  assert.equal(generateWorkout(30, 1).style, 'fitness');
  assert.equal(normalizeStyle('karate'), 'fitness');
  const tier = tierForAge(9);
  assert.match(coachLines(tier, 'taekwondo').intro, /taekwondo/i);
  assert.doesNotMatch(coachLines(tier).intro, /taekwondo/i);
  assert.equal(coachLines(tier, 'taekwondo').rest, coachLines(tier).rest);
});

test('scoring rewards finishing exercises', async () => {
  const { scoreWorkout } = await coach;
  const full = scoreWorkout([{ target: 10, progress: 10 }, { target: 20, progress: 20 }]);
  assert.equal(full.percent, 100);
  assert.equal(full.stars, 3);
  assert.equal(full.completed, 2);
  assert.equal(full.points, 300 + 100);
  const partial = scoreWorkout([{ target: 10, progress: 5 }, { target: 20, progress: 0 }]);
  assert.equal(partial.stars, 1);
  assert.equal(partial.completed, 0);
  assert.equal(scoreWorkout([]).stars, 0);
});

test('every move the coach demonstrates is counted, at one count per rep or second', async () => {
  const { MoveCounter, coachPose, DETECTORS, DEMO_PERIOD } = await moves;
  for (const [id, detector] of Object.entries(DETECTORS)) {
    const counted = run(new MoveCounter(id), seconds => coachPose(id, seconds), 10);
    if (detector.hold) {
      assert.ok(counted > 8 && counted <= 10, `${id} held ${counted}s`);
    } else {
      const expected = 10 / DEMO_PERIOD[id] * (detector.side ? 2 : 1);
      assert.ok(Math.abs(counted - expected) <= 1.5, `${id} counted ${counted}, expected about ${expected}`);
    }
  }
});

test('standing still never counts a rep or a hold', async () => {
  const { MoveCounter, DETECTORS, STANDING_POSE } = await moves;
  for (const id of Object.keys(DETECTORS)) {
    assert.equal(run(new MoveCounter(id), () => STANDING_POSE, 5), 0, id);
  }
});

test('moves do not count for a different exercise', async () => {
  const { MoveCounter, coachPose } = await moves;
  assert.equal(run(new MoveCounter('squats'), s => coachPose('reach', s), 6), 0);
  assert.equal(run(new MoveCounter('jacks'), s => coachPose('reach', s), 6), 0, 'arms alone are not a jumping jack');
  assert.equal(run(new MoveCounter('highKnees'), s => coachPose('march', s), 6), 0, 'a march is not a high knee');
  assert.equal(run(new MoveCounter('airplane'), s => coachPose('reach', s), 6) < 1, true);
  assert.equal(run(new MoveCounter('frontKick'), s => coachPose('highKnees', s), 6), 0, 'a high knee is not a front kick');
  assert.equal(run(new MoveCounter('sideKick'), s => coachPose('frontKick', s), 6), 0, 'a front kick is not a side kick');
  assert.equal(run(new MoveCounter('tkdPunch'), s => coachPose('punches', s), 6), 0, 'a sky punch is not a middle punch');
  assert.equal(run(new MoveCounter('lowBlock'), s => coachPose('punches', s), 6), 0);
  assert.equal(run(new MoveCounter('horseStance'), s => coachPose('squats', s), 6) < 1, true, 'a narrow squat is not a horse stance');
});

test('losing sight of the body pauses counting and resets half-finished reps', async () => {
  const { MoveCounter, coachPose } = await moves;
  const counter = new MoveCounter('squats');
  const down = coachPose('squats', 0.9);
  const up = coachPose('squats', 0);
  counter.update(down, 0);
  const hidden = up.map((point, index) => index === 27 ? { ...point, visibility: 0.1 } : point);
  assert.equal(counter.update(hidden, 100), 0);
  assert.equal(counter.update(up, 200), 0, 'the squat must start again after tracking returns');
  counter.update(down, 600);
  assert.equal(counter.update(up, 1200), 1);
});

test('holds only count continuous time between fresh samples', async () => {
  const { MoveCounter, coachPose } = await moves;
  const counter = new MoveCounter('airplane');
  const pose = coachPose('airplane', 5);
  assert.equal(counter.update(pose, 0), 0);
  assert.ok(Math.abs(counter.update(pose, 250) - 0.25) < 1e-9);
  assert.equal(counter.update(pose, 2000), 0, 'a long gap between samples does not count');
});

test('default coach settings change nothing about the workout', async () => {
  const { generateWorkout, DEFAULT_COACH_SETTINGS } = await coach;
  for (const age of [6, 10, 15, 30, 55, 80]) {
    for (let seed = 1; seed <= 10; seed++) {
      const plain = generateWorkout(age, seed);
      const withDefaults = generateWorkout(age, seed, { ...DEFAULT_COACH_SETTINGS });
      assert.deepEqual(withDefaults.steps, plain.steps);
      assert.equal(plain.rest, plain.tier.rest);
    }
  }
});

test('an educator can fix the age group, so a student\'s age does not matter', async () => {
  const { generateWorkout, tierFor } = await coach;
  for (const age of [5, 12, 40, 90]) {
    assert.equal(generateWorkout(age, 3, { ageGroup: 'teen' }).tier.id, 'teen');
    assert.equal(tierFor(age, { ageGroup: 'teen' }).id, 'teen');
  }
  assert.equal(generateWorkout(70, 3, { ageGroup: 'student' }).tier.id, 'golden');
});

test('educator settings remove moves, turn off jumping and set the rest', async () => {
  const { generateWorkout, EXERCISES, TIERS } = await coach;
  const excluded = ['squats', 'march', 'sideReach', 'punches'];
  for (const tier of TIERS) {
    for (let seed = 1; seed <= 30; seed++) {
      const workout = generateWorkout(tier.min, seed, { excluded, lowImpact: true, rest: 30 });
      assert.equal(workout.rest, 30);
      const ids = workout.steps.map(step => step.id);
      assert.equal(new Set(ids).size, ids.length);
      assert.equal(workout.steps[0].role, 'warmup');
      assert.equal(workout.steps.at(-1).role, 'cooldown');
      assert.ok(workout.steps.length >= 3, `${tier.id} has too few steps`);
      for (const id of ids) {
        assert.ok(!excluded.includes(id), `${id} was excluded`);
        assert.equal(EXERCISES[id].impact, 'low', `${id} jumps`);
      }
    }
  }
});

test('with most moves ruled out, the coach borrows allowed moves from other tiers', async () => {
  const { generateWorkout, cleanCoachSettings, EXERCISES } = await coach;
  // Leaves only reach, airplane and miniSquats, none of which teens normally do.
  const keep = ['reach', 'airplane', 'miniSquats'];
  const settings = cleanCoachSettings({ excluded: Object.keys(EXERCISES).filter(id => !keep.includes(id)) });
  const workout = generateWorkout(15, 1, settings);
  assert.equal(workout.tier.id, 'teen');
  assert.deepEqual(workout.steps.map(step => step.id).sort(), [...keep].sort());
  for (const step of workout.steps) assert.ok(step.target >= 2);
});

test('intensity scales reps and holds', async () => {
  const { generateWorkout } = await coach;
  const total = (intensity) => {
    let sum = 0;
    for (let seed = 1; seed <= 20; seed++) sum += generateWorkout(30, seed, { intensity }).steps.reduce((s, step) => s + step.target, 0);
    return sum;
  };
  const light = total('light');
  const standard = total('standard');
  const challenge = total('challenge');
  assert.ok(light < standard * 0.8, `${light} vs ${standard}`);
  assert.ok(challenge > standard * 1.15, `${challenge} vs ${standard}`);
});

test('broken settings from storage fall back to the default coach', async () => {
  const { readCoachSettings, cleanCoachSettings, DEFAULT_COACH_SETTINGS, MAX_MESSAGE } = await coach;
  assert.deepEqual(readCoachSettings({ intensity: 'extreme' }), { ...DEFAULT_COACH_SETTINGS, excluded: [] });
  assert.deepEqual(readCoachSettings(null), { ...DEFAULT_COACH_SETTINGS, excluded: [] });
  assert.equal(cleanCoachSettings({ message: 'x'.repeat(500) }).message.length, MAX_MESSAGE);
  assert.deepEqual(cleanCoachSettings({ excluded: ['jacks', 'jacks', 'squats'] }).excluded, ['jacks', 'squats']);
});

test('educator settings shape the taekwondo class too', async () => {
  const { generateWorkout, cleanCoachSettings, EXERCISES, TIERS } = await coach;
  const taekwondoOnly = Object.keys(EXERCISES).filter(id => EXERCISES[id].style === 'taekwondo');
  // Fixed age group: an older class keeps to low kicks for every student.
  for (let seed = 1; seed <= 20; seed++) {
    const workout = generateWorkout(12, seed, { ageGroup: 'golden', rest: 25 }, 'taekwondo');
    assert.equal(workout.tier.id, 'golden');
    assert.equal(workout.rest, 25);
    for (const step of workout.steps) assert.notEqual(EXERCISES[step.id].kick, 'high', step.id);
  }
  // Excluded taekwondo moves stay out; a class short of its own moves borrows
  // gym moves and still ends with a cool-down.
  const excluded = taekwondoOnly.filter(id => id !== 'bow' && id !== 'tkdPunch');
  for (const tier of TIERS) {
    for (let seed = 1; seed <= 20; seed++) {
      const workout = generateWorkout(tier.min, seed, cleanCoachSettings({ excluded }), 'taekwondo');
      const ids = workout.steps.map(step => step.id);
      assert.equal(new Set(ids).size, ids.length);
      assert.ok(ids.length >= 3, `${tier.id} has too few steps`);
      for (const id of ids) assert.ok(!excluded.includes(id), `${id} was excluded`);
      assert.equal(ids.at(-1), 'bow');
    }
  }
  // Intensity scales the taekwondo class.
  const volume = intensity => generateWorkout(30, 4, { intensity }, 'taekwondo').steps.reduce((sum, step) => sum + step.target, 0);
  assert.ok(volume('light') < volume('standard'));
  assert.ok(volume('challenge') > volume('standard'));
});

test('the gym workout never uses taekwondo moves, even when most gym moves are excluded', async () => {
  const { generateWorkout, cleanCoachSettings, EXERCISES } = await coach;
  const keep = ['reach', 'airplane', 'miniSquats'];
  const settings = cleanCoachSettings({ excluded: Object.keys(EXERCISES).filter(id => !keep.includes(id)) });
  for (let seed = 1; seed <= 10; seed++) {
    for (const step of generateWorkout(30, seed, settings).steps) assert.notEqual(EXERCISES[step.id].style, 'taekwondo', step.id);
  }
  // Keeping only taekwondo moves would leave no gym workout, so it is refused.
  const gymMoves = Object.keys(EXERCISES).filter(id => EXERCISES[id].style !== 'taekwondo');
  assert.throws(() => cleanCoachSettings({ excluded: gymMoves }), /too_few_exercises/);
});

test('the pose filter steadies jitter and rides out a brief dropout', async () => {
  const { createPoseFilter } = await import('../nexus/js/gym/pose-filter.js');
  const { STANDING_POSE, allVisible } = await moves;
  const filter = createPoseFilter();
  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.02;
  let rawError = 0;
  let filteredError = 0;
  for (let frame = 0; frame < 60; frame++) {
    const raw = STANDING_POSE.map(p => ({ ...p, x: p.x + noise(), y: p.y + noise() }));
    const out = filter.apply(raw, frame * 33);
    if (frame > 10) {
      rawError += Math.abs(raw[15].x - STANDING_POSE[15].x);
      filteredError += Math.abs(out[15].x - STANDING_POSE[15].x);
    }
  }
  assert.ok(filteredError < rawError * 0.7, 'smoothing cuts jitter');

  // One frame where the wrists vanish does not hide them.
  const dropped = STANDING_POSE.map((p, i) => (i === 15 || i === 16 ? { ...p, visibility: 0.05 } : p));
  assert.ok(allVisible(filter.apply(dropped, 60 * 33)), 'a single lost frame keeps the body in view');
  // A long dropout does.
  let out;
  for (let frame = 61; frame < 75; frame++) out = filter.apply(dropped, frame * 33);
  assert.equal(allVisible(out), false, 'a joint that stays lost drops out');
});
