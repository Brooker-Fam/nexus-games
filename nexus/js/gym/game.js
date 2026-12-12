import { createGymView } from './view.js';
import { GymRenderer } from './renderer.js';
import { createPoseTracker } from './tracker.js';
import { createPoseFilter } from './pose-filter.js';
import { MoveCounter, DETECTORS, FULL_BODY, allVisible, coachPose } from './moves.js';
import { generateWorkout, normalizeAge, normalizeStyle, tierFor, coachLines, stepTimeLimit, scoreWorkout, readCoachSettings, DEFAULT_COACH_SETTINGS, STYLES } from './coach.js';

const container = document.getElementById('tab-gym');
const view = createGymView(container);
const renderer = new GymRenderer(view.canvas);
const AGE_KEY = 'nexus-gym-age';
const STYLE_KEY = 'nexus-gym-style';
const READY_SECONDS = 5;
const FIRST_READY_SECONDS = 8;
const POSE_MAX_AGE = 350;

let active = false;
let phase = 'idle';
let mode = 'camera';
let voice = true;
let age = loadAge();
let style = loadStyle();
// Set by the player's educator (see lib/gym.js); defaults for everyone else.
let coachSettings = readCoachSettings(DEFAULT_COACH_SETTINGS);
let coachInfo = { managed: false, canEdit: false };
let pendingSettings = null;
let workout = newWorkout();
let stepIndex = 0;
let progress = 0;
let stepTime = 0;
let timer = 0;
let counter = null;
let results = [];
let landmarks = null;
let lastPoseTime = 0;
let calibrationSeconds = 0;
let calibrationTimestamp = 0;
let previousFrame = 0;
let animation = 0;
let startAttempt = 0;
let savedPhase = null;
let nudged = false;
let holdPressed = false;
let lastTap = 0;
let spoken = -1;
let coachClock = 0;

const poseFilter = createPoseFilter();
const tracker = createPoseTracker({
  video: view.video,
  onPose: receivePose,
  onStatus: status => {
    if (status === 'requesting') setStatus('Allow camera access so Coach Whiskers can see you.');
    if (status === 'loading') setStatus('Loading body tracking. The first download may take a moment.');
  },
  onError: cameraError,
});

function loadAge() {
  try {
    const saved = localStorage.getItem(AGE_KEY);
    if (saved !== null) return normalizeAge(saved);
  } catch {}
  return 10;
}

function loadStyle() {
  try { return normalizeStyle(localStorage.getItem(STYLE_KEY)); }
  catch { return 'fitness'; }
}

const isTaekwondo = () => workout.style === 'taekwondo';
const className = () => isTaekwondo() ? 'taekwondo class' : 'gym class';

function newWorkout() {
  return generateWorkout(age, Date.now(), coachSettings, style);
}

const ageFixed = () => coachSettings.ageGroup !== 'student';
const teacherMessage = () => coachSettings.message
  ? ` A message from your teacher: ${coachSettings.message}${/[.!?]$/.test(coachSettings.message) ? '' : '.'}` : '';

// Loads the educator's coach settings. They take effect at once when no class
// is running, otherwise when the class ends.
async function loadCoachSettings(user) {
  if (!user) return;
  try {
    const res = await fetch('/api/auth/gym/coach', { credentials: 'same-origin' });
    if (!res.ok) return;
    const data = await res.json();
    pendingSettings = { settings: readCoachSettings(data.settings), info: { managed: !!data.managed, canEdit: !!data.canEdit } };
    applyPendingSettings();
  } catch {}
}

function applyPendingSettings() {
  if (!pendingSettings || !['idle', 'error', 'results'].includes(phase)) return;
  const before = JSON.stringify([coachSettings, coachInfo]);
  coachSettings = pendingSettings.settings;
  coachInfo = pendingSettings.info;
  pendingSettings = null;
  if (JSON.stringify([coachSettings, coachInfo]) === before) return;
  if (phase !== 'results') {
    workout = newWorkout();
    if (active) showWorkout();
  }
}

function setStatus(message) {
  if (view.status.textContent !== message) view.status.textContent = message;
}

function say(text, { speak = true } = {}) {
  view.bubble.textContent = text;
  if (!speak || !voice || !window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = workout.tier.id === 'golden' ? 0.95 : workout.tier.id === 'little' ? 1.05 : 1.1;
  utterance.pitch = 1.15;
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}

// Short call-outs (rep numbers) that must not cut off the coach's sentence.
function callOut(text) {
  if (!voice || !window.speechSynthesis || speechSynthesis.speaking) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.3;
  speechSynthesis.speak(utterance);
}

function hush() {
  window.speechSynthesis?.cancel();
}

const currentStep = () => workout.steps[stepIndex];
const lines = () => coachLines(workout.tier, workout.style);
const pick = list => list[Math.floor(Math.random() * list.length)];
const amount = step => step.kind === 'hold' ? `${step.target} seconds` : `${step.target}${DETECTORS[step.id].side ? ' total' : ''}`;

function bestKey() {
  return `nexus-gym-best-${mode}-${workout.tier.id}${isTaekwondo() ? '-taekwondo' : ''}`;
}

function readBest() {
  try { return Math.max(0, Number(localStorage.getItem(bestKey())) || 0); }
  catch { return 0; }
}

function updateHud() {
  view.points.textContent = String(scoreWorkout(liveResults()).points);
  view.stepStat.textContent = ['idle', 'error', 'results', 'loading', 'calibrating'].includes(phase)
    ? '–' : `${stepIndex + 1}/${workout.steps.length}`;
  view.best.textContent = String(readBest());
}

function liveResults() {
  const list = [...results];
  if (['active', 'ready', 'paused'].includes(phase) && currentStep() && list.length === stepIndex) {
    list.push({ id: currentStep().id, target: currentStep().target, progress });
  }
  return list;
}

// Show the age tier, a note for the youngest and oldest players, and the plan.
function showWorkout() {
  const tier = workout.tier;
  view.ageInput.value = String(age);
  view.tierLabel.textContent = `${tier.label} · ages ${tier.min}${tier.max >= 100 ? '+' : `–${tier.max}`}`;
  const notes = isTaekwondo() ? {
    little: 'Tiger punches, blocks and front kicks. A grown-up should stay nearby.',
    junior: 'Front and side kicks, punches, blocks and stances.',
    teen: 'More kicks and longer stance holds.',
    adult: 'Full class: front and side kicks, punches, blocks and stances.',
    active: 'Low kicks only, with punches, blocks and balance. Keep a chair close.',
    golden: 'Gentle punches, blocks and small kicks. Keep a sturdy chair within reach.',
  } : {
    little: 'Short, playful moves. A grown-up should stay nearby.',
    junior: 'Fun, active moves with a little more challenge.',
    teen: 'More reps and a squat hold to build strength.',
    adult: 'Full-intensity class with jumping and holds.',
    active: 'Low impact: no jumping, gentler reps, longer rests.',
    golden: 'Gentle and seated-friendly. Keep a sturdy chair within reach.',
  };
  view.ageNote.textContent = ageFixed() ? `Your teacher picked the ${tier.label} class. ${notes[tier.id]}` : notes[tier.id];
  view.ageField.hidden = ageFixed();
  if (phase === 'idle') view.overlayText.textContent = `${ageFixed() ? 'Turn on your camera' : 'Tell Coach Whiskers how old you are, then turn on your camera'}. Stand back so your whole body fits on screen.`;
  renderTeacherNote();
  for (const value of Object.keys(STYLES)) view[`style-${value}`].checked = value === workout.style;
  view.planMinutes.textContent = `about ${workout.minutes} min`;
  renderPlan();
  if (phase === 'idle') {
    view.overlayTitle.textContent = `Time for ${className()}.`;
    say(`${lines().intro}${teacherMessage()} I made you a ${workout.steps.length} part workout. Press start when you're ready!`, { speak: false });
  }
  updateHud();
}

function renderTeacherNote() {
  const note = view.teacherNote;
  note.replaceChildren();
  note.hidden = !coachInfo.managed && !coachInfo.canEdit;
  if (note.hidden) return;
  if (coachInfo.canEdit) {
    note.append(coachInfo.managed ? 'Previewing the class you set for your students. ' : 'You can set up this class for your students. ');
    const link = document.createElement('a');
    link.href = '/manage/#gym-coach';
    link.textContent = coachInfo.managed ? 'Change coach settings' : 'Coach settings';
    note.append(link);
  } else {
    note.textContent = 'Your teacher set up today’s class.';
  }
}

function renderPlan() {
  view.plan.innerHTML = '';
  workout.steps.forEach((step, index) => {
    const item = document.createElement('li');
    const result = results[index];
    const running = index === stepIndex && ['ready', 'active', 'paused', 'rest'].includes(phase) && !result;
    item.className = result ? (result.progress >= result.target ? 'is-done' : 'is-partial') : running ? 'is-current' : '';
    const role = step.role === 'warmup' ? 'Warm-up' : step.role === 'cooldown' ? 'Cool-down' : '';
    const name = document.createElement('span');
    name.textContent = step.name;
    if (role) {
      const tag = document.createElement('small');
      tag.textContent = role;
      name.append(' ', tag);
    }
    const target = document.createElement('b');
    target.textContent = result
      ? `${Math.floor(Math.min(result.progress, result.target))}/${step.target}${step.kind === 'hold' ? 's' : ''}`
      : step.kind === 'hold' ? `${step.target}s` : `×${step.target}`;
    item.append(name, target);
    view.plan.append(item);
  });
}

function controls() {
  const ongoing = !['idle', 'error', 'results'].includes(phase);
  view.startButton.hidden = ongoing;
  view.demoButton.hidden = ongoing;
  view.stopButton.hidden = !ongoing;
  view.pauseButton.hidden = !['ready', 'active', 'rest', 'paused'].includes(phase);
  view.pauseButton.textContent = phase === 'paused' ? 'Resume' : 'Pause';
  view.skipButton.hidden = !['ready', 'active', 'rest'].includes(phase) || (phase === 'active' && !coachSettings.allowSkip);
  view.skipButton.textContent = phase === 'rest' ? 'I’m ready' : phase === 'ready' ? 'Start now' : 'Skip';
  view.ageInput.disabled = ongoing;
  view.shuffleButton.disabled = ongoing;
  for (const value of Object.keys(STYLES)) view[`style-${value}`].disabled = ongoing;
  view.overlay.hidden = !['idle', 'loading', 'error', 'paused', 'calibrating'].includes(phase);
  view.calibrationFill.hidden = phase !== 'calibrating';
  view.results.hidden = phase !== 'results';
  const step = currentStep();
  view.tapZone.hidden = mode !== 'demo' || phase !== 'active';
  view.repButton.innerHTML = step?.kind === 'hold' ? 'Hold to keep the pose <kbd>Space</kbd>' : 'Count a rep <kbd>Space</kbd>';
  container.dataset.mode = mode;
  container.dataset.style = workout.style;
  container.dataset.phase = phase;
  view.canvas.setAttribute('aria-label', mode === 'demo'
    ? `${isTaekwondo() ? 'Taekwondo' : 'Gym'} class without camera. Coach Whiskers shows each move. Press Space for each rep, or hold Space during holds.`
    : 'Mirrored camera view. Coach Whiskers counts your reps.');
  renderPlan();
}

function stopSession(message = 'Class is not running. Ready when you are.') {
  startAttempt++;
  tracker.stop();
  hush();
  phase = 'idle';
  landmarks = null;
  poseFilter.reset();
  counter = null;
  savedPhase = null;
  holdPressed = false;
  results = [];
  stepIndex = 0;
  progress = 0;
  renderer.pops = [];
  view.bubble.textContent = `${lines().intro}${teacherMessage()} I made you a ${workout.steps.length} part workout. Press start when you're ready!`;
  view.overlayTitle.textContent = `Time for ${className()}.`;
  view.overlayText.textContent = `${ageFixed() ? 'Turn on your camera' : 'Tell Coach Whiskers how old you are, then turn on your camera'}. Stand back so your whole body fits on screen.`;
  controls();
  updateHud();
  setStatus(message);
  applyPendingSettings();
}

async function startCamera() {
  stopSession();
  mode = 'camera';
  phase = 'loading';
  const attempt = ++startAttempt;
  view.overlayTitle.textContent = isTaekwondo() ? 'Opening the dojang' : 'Opening the gym';
  view.overlayText.textContent = 'Your camera stays on this device. Prop it up and step back so your head and feet are in view.';
  controls();
  window.posthog?.capture('gym_class_started', { mode, style: workout.style, tier: workout.tier.id, steps: workout.steps.length });
  try {
    await tracker.start();
    if (!active || attempt !== startAttempt) return;
    phase = 'calibrating';
    calibrationSeconds = 0;
    calibrationTimestamp = 0;
    view.calibrationFill.value = 0;
    view.overlayTitle.textContent = 'Let me see you!';
    view.overlayText.textContent = 'Step back until your head, hands and feet are all on screen, then stand still.';
    setStatus('Looking for your whole body…');
    say(workout.tier.kidNames ? 'Step back so I can see all of you, from your head to your toes!' : 'Step back so I can see your whole body, head to feet.');
    controls();
  } catch (error) {
    if (attempt === startAttempt && error.name !== 'AbortError') cameraError(error);
  }
}

function cameraError(error) {
  if (!active) return;
  stopSession();
  phase = 'error';
  view.overlayTitle.textContent = 'Camera could not start';
  const messages = {
    NotAllowedError: 'Camera access was blocked. Allow it in your browser’s site settings, then try again.',
    NotFoundError: 'No camera was found. Connect one, or play without a camera.',
    NotReadableError: 'The camera is busy. Close other camera apps, then try again.',
    SecurityError: 'Open the game over HTTPS or localhost to use the camera.',
  };
  const message = messages[error.name] || error.message || 'Body tracking could not load. Check your connection, or play without a camera.';
  view.overlayText.textContent = message;
  setStatus(message);
  controls();
  window.posthog?.capture('gym_camera_failed', { reason: error.reason || error.name || 'unknown' });
  const handled = ['NotAllowedError', 'NotFoundError', 'NotReadableError', 'SecurityError', 'AbortError'];
  if (!error.expected && !handled.includes(error.name)) {
    window.posthog?.captureException?.(error, { game: 'gym', phase: 'camera' });
  }
}

function startDemo() {
  stopSession();
  mode = 'demo';
  window.posthog?.capture('gym_class_started', { mode, style: workout.style, tier: workout.tier.id, steps: workout.steps.length });
  beginClass();
}

function beginClass() {
  results = [];
  stepIndex = 0;
  say(`${lines().intro}${teacherMessage()} First up, ${currentStep().name}.`);
  enterReady(FIRST_READY_SECONDS);
}

function enterReady(seconds = READY_SECONDS) {
  const step = currentStep();
  phase = 'ready';
  timer = seconds;
  progress = 0;
  stepTime = 0;
  nudged = false;
  spoken = -1;
  coachClock = 0;
  counter = new MoveCounter(step.id, view.video.videoWidth / view.video.videoHeight || 16 / 9);
  if (stepIndex > 0) say(`${step.name}! ${amount(step)}. ${step.cue}`);
  else view.bubble.textContent = `${lines().intro} First up: ${step.name}, ${amount(step)}. ${step.cue}`;
  setStatus(`Get ready: ${step.name}. Watch the coach.`);
  controls();
  updateHud();
}

function enterActive() {
  phase = 'active';
  counter?.reset();
  callOutGo();
  if (mode === 'demo' && document.activeElement?.tagName === 'BUTTON') view.repButton.focus({ preventScroll: true });
  setStatus(mode === 'demo'
    ? (currentStep().kind === 'hold' ? 'Hold Space (or the button) while you hold the pose.' : 'Press Space (or the button) for each rep you do.')
    : 'Go! Coach is counting.');
  controls();
}

function callOutGo() {
  hush();
  say(currentStep().kind === 'hold' ? 'Hold it!' : 'Go!');
  window.sfxTone?.(880, 'square', 0.12, 0.005, 0.12, 0);
}

function addProgress(amountGained) {
  if (phase !== 'active' || amountGained <= 0) return;
  const step = currentStep();
  const before = progress;
  progress = Math.min(step.target, progress + amountGained);
  if (step.kind === 'reps') {
    for (let rep = Math.floor(before) + 1; rep <= Math.floor(progress); rep++) {
      renderer.pop(`${rep}`);
      window.sfxTone?.(420 + Math.min(rep, 40) * 14, 'sine', 0.1, 0.005, 0.1, 0);
      const left = step.target - rep;
      if (rep !== step.target && (step.target <= 20 || rep % 5 === 0 || left <= 3)) callOut(String(rep));
    }
  } else {
    const left = Math.ceil(step.target - progress);
    if (left !== spoken && left > 0 && (left <= 3 || left === Math.ceil(step.target / 2))) {
      spoken = left;
      callOut(left === Math.ceil(step.target / 2) && left > 3 ? 'Halfway!' : String(left));
    }
  }
  updateHud();
  if (progress >= step.target) finishStep(true);
}

function finishStep(complete) {
  const step = currentStep();
  results[stepIndex] = { id: step.id, target: step.target, progress };
  window.sfxTone?.(complete ? 660 : 330, 'triangle', 0.25, 0.01, 0.25, complete ? 990 : 220);
  if (stepIndex >= workout.steps.length - 1) return finishClass();
  const next = workout.steps[stepIndex + 1];
  const comment = complete ? pick(lines().praise) : lines().timeout;
  say(`${comment} ${lines().rest} Next up, ${next.name}.`);
  renderer.pop(complete ? '★' : '✓');
  phase = 'rest';
  timer = workout.rest;
  setStatus(`Rest. Next up: ${next.name}.`);
  controls();
  updateHud();
}

function nextStep() {
  stepIndex++;
  enterReady();
}

function finishClass() {
  phase = 'results';
  tracker.stop();
  landmarks = null;
  poseFilter.reset();
  holdPressed = false;
  const score = scoreWorkout(results);
  if (score.points > readBest()) {
    try { localStorage.setItem(bestKey(), String(score.points)); } catch {}
  }
  view.resultGrade.textContent = score.grade;
  view.resultPoints.textContent = String(score.points);
  view.resultDone.textContent = `${score.completed}/${workout.steps.length}`;
  view.resultPercent.textContent = `${score.percent}%`;
  view.resultStars.textContent = '★'.repeat(score.stars) + '☆'.repeat(3 - score.stars);
  view.resultStars.setAttribute('aria-label', `${score.stars} of 3 stars`);
  view.resultTitle.textContent = isTaekwondo()
    ? (score.stars === 3 ? 'Black belt class!' : score.stars === 2 ? 'Great training!' : 'Nice job showing up!')
    : (score.stars === 3 ? 'Gold star workout!' : score.stars === 2 ? 'Great workout!' : 'Nice job showing up!');
  say(`${lines().done} You got ${score.stars} star${score.stars === 1 ? '' : 's'}.`);
  setStatus(mode === 'camera' ? 'Class complete. Camera off.' : 'Class complete. Try it with your camera next time!');
  window.posthog?.capture('gym_class_finished', { mode, style: workout.style, tier: workout.tier.id, percent: score.percent, stars: score.stars });
  controls();
  updateHud();
}

function skip() {
  if (phase === 'rest') nextStep();
  else if (phase === 'ready') enterActive();
  else if (phase === 'active' && coachSettings.allowSkip) finishStep(false);
}

function togglePause() {
  if (phase === 'paused') {
    phase = savedPhase;
    savedPhase = null;
    previousFrame = performance.now();
    counter?.reset();
    setStatus('Back to it!');
  } else if (['ready', 'active', 'rest'].includes(phase)) {
    savedPhase = phase;
    phase = 'paused';
    holdPressed = false;
    hush();
    view.overlayTitle.textContent = 'Water break';
    view.overlayText.textContent = 'Class is paused. Resume when you are ready.';
    setStatus(mode === 'camera' ? 'Paused. Camera is still on; End class turns it off.' : 'Paused.');
  }
  controls();
}

function receivePose(points, timestamp) {
  if (!active || mode !== 'camera' || phase === 'idle') return;
  const lag = performance.now() - timestamp;
  if (!Number.isFinite(timestamp) || lag < 0 || lag > POSE_MAX_AGE || timestamp <= lastPoseTime) {
    landmarks = null;
    poseFilter.reset();
    counter?.reset();
    return;
  }
  landmarks = poseFilter.apply(points, timestamp).map(point => ({ ...point, x: 1 - point.x }));
  lastPoseTime = timestamp;
  if (phase === 'calibrating') {
    const elapsed = (timestamp - calibrationTimestamp) / 1000;
    calibrationTimestamp = timestamp;
    if (allVisible(landmarks, FULL_BODY)) {
      if (elapsed > 0 && elapsed < 0.4) calibrationSeconds += elapsed;
      setStatus('Got you! Hold still…');
    } else {
      calibrationSeconds = 0;
      setStatus('Coach needs to see your head, both hands and both feet.');
    }
    view.calibrationFill.value = Math.min(100, calibrationSeconds / 1.5 * 100);
    if (calibrationSeconds >= 1.5) beginClass();
    return;
  }
  if (phase === 'active' && counter) addProgress(counter.update(landmarks, timestamp));
}

function isTracked(now) {
  if (mode === 'demo') return true;
  return now - lastPoseTime < POSE_MAX_AGE && Boolean(counter?.canSee(landmarks));
}

function frame(now) {
  if (!active) return;
  animation = requestAnimationFrame(frame);
  const elapsed = (now - previousFrame) / 1000;
  if (elapsed < (['idle', 'results', 'error'].includes(phase) ? 1 / 20 : 1 / 60)) return;
  previousFrame = now;
  const delta = Math.min(elapsed, 0.1);
  const tracked = isTracked(now);
  const step = currentStep();
  if (phase === 'ready' && step) {
    coachClock += delta;
    if (tracked) {
      timer -= delta;
      if (timer <= 0) enterActive();
    } else {
      setStatus(`Coach can’t see you. Step back into view to start ${step.name}.`);
    }
  } else if (phase === 'active' && step) {
    coachClock += delta;
    if (tracked) {
      stepTime += delta;
      if (mode === 'demo' && step.kind === 'hold' && holdPressed) addProgress(delta);
      const limit = stepTimeLimit(step, workout.tier);
      if (!nudged && stepTime > limit * 0.6 && progress < step.target * 0.6) {
        nudged = true;
        say(lines().nudge);
      }
      if (phase === 'active' && stepTime >= limit) finishStep(false);
      else if (mode === 'camera') setStatus(`${step.name}: ${Math.floor(progress)} of ${step.target}${step.kind === 'hold' ? ' seconds' : ''}. Time left ${Math.ceil(limit - stepTime)}s.`);
    } else {
      setStatus('Coach can’t see you. Step back so your whole body is in view. The clock is paused.');
    }
  } else if (phase === 'rest') {
    coachClock += delta;
    timer -= delta;
    if (timer <= 0) nextStep();
  } else if (phase === 'idle' || phase === 'error') {
    coachClock += delta;
  }
  const showStep = ['ready', 'active', 'rest', 'paused'].includes(phase) ? currentStep() : null;
  const coachStep = phase === 'rest' ? workout.steps[stepIndex + 1] : showStep;
  const video = mode === 'camera' && view.video.srcObject ? view.video : null;
  // The coach demonstrates while you get ready, rest, or play without a camera.
  const coachVisible = (mode === 'demo' && phase !== 'results') || ['ready', 'active', 'rest', 'paused'].includes(phase) || (!video && phase === 'idle');
  const idleMoves = isTaekwondo() ? ['frontKick', 'tkdPunch', 'sideKick', 'highBlock'] : ['jacks', 'squats', 'punches', 'reach'];
  const coachId = coachStep?.id || idleMoves[Math.floor(coachClock / 4) % 4];
  renderer.render({
    video,
    landmarks: video && now - lastPoseTime < POSE_MAX_AGE ? landmarks : null,
    highlight: showStep ? DETECTORS[showStep.id].needs : [],
    coach: coachVisible ? coachPose(coachId, coachClock, video ? 0.5 : 0.62) : null,
    phase: phase === 'paused' ? savedPhase : phase,
    step: showStep,
    stepNumber: stepIndex + 1,
    stepCount: workout.steps.length,
    progress,
    timer,
    lost: !tracked,
    nextLabel: phase === 'rest' && coachStep ? `Next: ${coachStep.name} · ${amount(coachStep)}` : phase === 'ready' && step ? `${step.name} · ${amount(step)}` : '',
    time: now / 1000,
    delta,
  });
}

function changeAge() {
  const value = Number(view.ageInput.value);
  if (!Number.isFinite(value) || value <= 0) return;
  const next = normalizeAge(value);
  const changedTier = tierFor(next, coachSettings) !== workout.tier;
  age = next;
  try { localStorage.setItem(AGE_KEY, String(age)); } catch {}
  if (changedTier) workout = newWorkout();
  showWorkout();
}

function tapRep() {
  if (mode !== 'demo' || phase !== 'active') return;
  const step = currentStep();
  if (step.kind === 'hold') {
    holdPressed = true;
    return;
  }
  const now = performance.now();
  if (now - lastTap < 120) return;
  lastTap = now;
  addProgress(1);
}

view.startButton.addEventListener('click', startCamera);
view.demoButton.addEventListener('click', startDemo);
view.againButton.addEventListener('click', () => {
  workout = newWorkout();
  stopSession();
  showWorkout();
});
view.stopButton.addEventListener('click', () => stopSession('Class ended. Camera off.'));
view.pauseButton.addEventListener('click', togglePause);
view.skipButton.addEventListener('click', skip);
view.shuffleButton.addEventListener('click', () => {
  workout = newWorkout();
  showWorkout();
  say(`Here's a fresh workout. ${workout.steps.map(step => step.name).join(', ')}.`, { speak: false });
});
view.ageForm.addEventListener('submit', event => event.preventDefault());
view.styleGroup.addEventListener('change', event => {
  if (event.target.name !== 'gym-style' || !['idle', 'error', 'results'].includes(phase)) return;
  style = normalizeStyle(event.target.value);
  try { localStorage.setItem(STYLE_KEY, style); } catch {}
  workout = newWorkout();
  if (phase === 'results') stopSession();
  showWorkout();
  if (phase !== 'idle') say(`${lines().intro} I made you a ${workout.steps.length} part class.`, { speak: false });
  controls();
});
view.ageInput.addEventListener('input', changeAge);
view.ageInput.addEventListener('change', () => {
  view.ageInput.value = String(age);
});
view.soundButton.addEventListener('click', () => {
  voice = !voice;
  if (!voice) hush();
  view.soundButton.textContent = voice ? 'Coach voice on' : 'Coach voice off';
  view.soundButton.setAttribute('aria-pressed', String(voice));
});
view.repButton.addEventListener('pointerdown', event => {
  event.preventDefault();
  tapRep();
});
for (const type of ['pointerup', 'pointerleave', 'pointercancel']) {
  view.repButton.addEventListener(type, () => { holdPressed = false; });
}
window.addEventListener('keydown', event => {
  if (!active) return;
  const focused = document.activeElement;
  if (/INPUT|SELECT|TEXTAREA/.test(focused?.tagName)) return;
  if (event.key === 'Escape') togglePause();
  if (event.key !== ' ' || mode !== 'demo' || phase !== 'active') return;
  // Space always counts here, even with a control focused, so it never
  // presses Skip or Pause by accident.
  event.preventDefault();
  if (!event.repeat) tapRep();
});
window.addEventListener('keyup', event => {
  if (event.key !== ' ') return;
  holdPressed = false;
  if (active && mode === 'demo' && phase === 'active') event.preventDefault();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && active && !['idle', 'results', 'error'].includes(phase)) {
    stopSession('Class stopped because the page was hidden. Start again when you are ready.');
  }
});
window.addEventListener('pagehide', () => tracker.stop());

window.NexusAuth?.onChange(loadCoachSettings);

window.registerGame('gym', {
  init() {
    active = true;
    stopSession();
    showWorkout();
    previousFrame = performance.now();
    animation = requestAnimationFrame(frame);
  },
  cleanup() {
    active = false;
    cancelAnimationFrame(animation);
    stopSession();
  },
});
document.getElementById('tab-btn-gym').addEventListener('click', function () {
  window.switchTab('gym', this);
});
if (location.hash === '#gym') window.switchTab('gym', document.getElementById('tab-btn-gym'));
