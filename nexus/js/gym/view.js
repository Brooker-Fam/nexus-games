import { MIN_AGE, MAX_AGE, STYLES } from './coach.js';

const COACH_FACE = `
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M12 26 L14 6 L28 18 Z M52 26 L50 6 L36 18 Z" fill="#f2a65a"/>
    <circle cx="32" cy="34" r="22" fill="#f2a65a"/>
    <rect x="10" y="20" width="44" height="6" fill="#e74c3c"/>
    <ellipse cx="24" cy="33" rx="3" ry="4" fill="#1b1b1b"/>
    <ellipse cx="40" cy="33" rx="3" ry="4" fill="#1b1b1b"/>
    <circle cx="32" cy="40" r="2.4" fill="#ff7aa2"/>
    <path d="M26 42 L6 40 M26 44 L7 47 M38 42 L58 40 M38 44 L57 47" stroke="#5a3115" stroke-width="1"/>
    <path d="M28 46 Q32 50 36 46" stroke="#5a3115" stroke-width="1.6" fill="none"/>
  </svg>`;

export function createGymView(container) {
  container.innerHTML = `
    <section class="gym-class" aria-labelledby="gym-title">
      <div class="gym-heading">
        <div>
          <p class="gym-eyebrow">CAMERA P.E. · COACHED WORKOUTS</p>
          <h1 id="gym-title">GYM <span>CLASS</span></h1>
          <p class="gym-tagline">Coach Whiskers watches your moves and counts every rep. Pick a gym workout or a taekwondo class.</p>
        </div>
        <div class="gym-stats" aria-label="Workout statistics">
          <div class="gym-stat"><span>Points</span><strong data-ref="points">0</strong></div>
          <div class="gym-stat"><span>Exercise</span><strong data-ref="stepStat">–</strong></div>
          <div class="gym-stat"><span>Best</span><strong data-ref="best">0</strong></div>
        </div>
      </div>
      <div class="gym-layout">
        <div class="gym-main">
          <div class="gym-stage ph-no-capture" data-ph-no-capture>
            <canvas class="ph-no-capture" data-ref="canvas" width="960" height="540" tabindex="0" aria-label="Gym Class stage"></canvas>
            <video class="ph-no-capture" data-ref="video" autoplay playsinline muted hidden aria-hidden="true"></video>
            <div class="gym-overlay" data-ref="overlay">
              <p class="gym-kicker">THE BELL IS RINGING</p>
              <h2 data-ref="overlayTitle">Time for gym class.</h2>
              <p data-ref="overlayText">Tell Coach Whiskers how old you are, then turn on your camera.</p>
            </div>
            <div class="gym-tap" data-ref="tapZone" hidden>
              <button class="gym-button gym-button-primary" data-ref="repButton" type="button">Count a rep <kbd>Space</kbd></button>
            </div>
          </div>
          <div class="gym-statusbar">
            <span class="gym-status-light" aria-hidden="true"></span>
            <p data-ref="status" role="status" aria-live="polite">Ready when you are.</p>
          </div>
          <progress class="gym-calibration" data-ref="calibrationFill" max="100" value="0" aria-label="Body check progress" hidden></progress>
          <section class="gym-results" data-ref="results" aria-label="Workout results" hidden>
            <div class="gym-results-title"><span>CLASS DISMISSED</span><h2 data-ref="resultTitle">Great workout!</h2><p class="gym-stars" data-ref="resultStars" aria-label="Stars"></p></div>
            <div class="gym-result-grid">
              <div><strong data-ref="resultGrade">A</strong><span>Grade</span></div>
              <div><strong data-ref="resultPoints">0</strong><span>Points</span></div>
              <div><strong data-ref="resultDone">0</strong><span>Exercises done</span></div>
              <div><strong data-ref="resultPercent">0%</strong><span>Of the plan</span></div>
            </div>
            <button class="gym-button gym-button-primary" data-ref="againButton" type="button">New class <span aria-hidden="true">↻</span></button>
          </section>
        </div>
        <aside class="gym-sidebar" aria-label="Coach and workout plan">
          <div class="gym-card gym-coach">
            <div class="gym-coach-row">
              <div class="gym-coach-face">${COACH_FACE}</div>
              <div><strong>Coach Whiskers</strong><small data-ref="tierLabel">P.E. teacher</small></div>
            </div>
            <p class="gym-bubble" data-ref="bubble" aria-live="polite">Hi! How old are you? I'll make a workout just right for you.</p>
            <p class="gym-teacher" data-ref="teacherNote" hidden></p>
          </div>
          <form class="gym-card" data-ref="ageForm">
            <fieldset class="gym-style" data-ref="styleGroup">
              <legend>Class</legend>
              <div class="gym-style-row">
                ${Object.entries(STYLES).map(([value, label]) => `
                <label><input type="radio" name="gym-style" value="${value}" data-ref="style-${value}"><span>${label}</span></label>`).join('')}
              </div>
            </fieldset>
            <label class="gym-age" for="gym-age" data-ref="ageField">How old are you?
              <span class="gym-age-row">
                <input id="gym-age" data-ref="ageInput" type="number" inputmode="numeric" min="${MIN_AGE}" max="${MAX_AGE}" step="1" value="10">
                <span>years</span>
              </span>
            </label>
            <p class="gym-age-note" data-ref="ageNote"></p>
            <button class="gym-button gym-button-secondary" data-ref="shuffleButton" type="button">New workout <span aria-hidden="true">↻</span></button>
          </form>
          <div class="gym-card">
            <button class="gym-button gym-button-primary" data-ref="startButton" type="button">Start with camera <span aria-hidden="true">↗</span></button>
            <button class="gym-button gym-button-secondary" data-ref="demoButton" type="button">Play without camera <span aria-hidden="true">→</span></button>
            <div class="gym-session-controls">
              <button class="gym-button gym-button-small" data-ref="pauseButton" type="button" hidden>Pause</button>
              <button class="gym-button gym-button-small" data-ref="skipButton" type="button" hidden>Skip</button>
              <button class="gym-button gym-button-small" data-ref="stopButton" type="button" hidden>End class</button>
              <button class="gym-button gym-button-small" data-ref="soundButton" type="button" aria-pressed="true">Coach voice on</button>
            </div>
            <p class="gym-privacy"><span aria-hidden="true">◈</span> Your camera is processed on this device. Nothing is uploaded.</p>
          </div>
          <div class="gym-card">
            <div class="gym-plan-heading"><h2>Today's plan</h2><span data-ref="planMinutes"></span></div>
            <ol class="gym-plan" data-ref="plan"></ol>
          </div>
          <p class="gym-safety">Clear space around you and wear shoes or bare feet, not socks. Kids: have a grown-up nearby. Stop if anything hurts or you feel dizzy, and check with a doctor before starting a new exercise routine.</p>
        </aside>
      </div>
    </section>`;
  const refs = {};
  container.querySelectorAll('[data-ref]').forEach(element => {
    refs[element.dataset.ref] = element;
  });
  refs.video.muted = true;
  return refs;
}
