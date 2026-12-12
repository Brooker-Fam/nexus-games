# Gym Class

The Gym Class tab is a free, single-player camera workout. Coach Whiskers builds a workout from the player's age, shows each move with an animated demo, and counts reps and hold time from the camera.

## Age tiers

`js/gym/coach.js` maps the age (5–110, saved on the device under `nexus-gym-age`) to a tier:

| Tier | Ages | Main moves | Rest | Notes |
|------|------|-----------|------|-------|
| Little Movers | 5–7 | 5 | 10 s | Playful names (Star Jumps, Frog Squats), small counts |
| Junior Athletes | 8–11 | 6 | 8 s | Playful names, adds high knees and toe touches |
| Teen Training | 12–17 | 7 | 6 s | Standard names, adds a squat hold |
| Adult Fitness | 18–49 | 7 | 6 s | Highest volume |
| Active Living | 50–64 | 6 | 10 s | Low impact: no jumping |
| Gentle Movement | 65+ | 5 | 15 s | Low impact, chair squats, keep a chair nearby |

Each workout is a warm-up, a shuffled main set from the tier's pool (similar moves are never back to back), and a cool-down. Targets vary by ±15% and are rounded (even for two-sided moves, multiples of 5 seconds for holds). **New workout** reshuffles. The coach's lines (intro, praise, nudges, rest) change tone by tier and are spoken with the browser's speech synthesis.

## Taekwondo class

The **Class** picker switches between the gym workout and a taekwondo class (saved on the device under `nexus-gym-style`). Taekwondo uses the same age tiers, rests, timing and scoring, with its own plan per tier in `TAEKWONDO` (`js/gym/coach.js`): a warm-up, a shuffled main set, and a bow to finish.

| Tier | Moves |
|------|-------|
| Little Movers, Junior Athletes | Middle punch, high and low blocks, front kick, horse stance, kick chamber hold; juniors add the side kick |
| Teen Training, Adult Fitness | The full set, with more reps and longer stance holds |
| Active Living, Gentle Movement | Punches, blocks, a low front kick (knee height) and a balance hold. No high or side kicks; keep a chair nearby |

Kicks and the chamber hold are never back to back, and neither are the two blocks. Coach Whiskers' intro, cheers and closing change for the taekwondo class, and best scores are kept separately (`nexus-gym-best-<mode>-<tier>-taekwondo`).

Detection, all from a front-facing camera:

- **Front kick**: the kicking foot rises to about hip height, then lands level with the standing foot. The low front kick only needs to reach the standing knee.
- **Side kick**: the foot travels out to the side by about a torso length and well off the floor.
- **Middle punch**: from a fist low at the hip to a fist at chest height near the body's centre line (a punch toward the camera).
- **High block**: the wrist rises above the head. **Low block**: the fist starts up by the shoulder and sweeps down and outside the same-side hip.
- **Horse stance**: feet wider than 1.6× shoulder width with bent knees. **Kick chamber**: one knee held near hip height.
- **Bow**: the head drops from well above the shoulders to about their level.

The detectors check the shape of the move, not technique, power or which foot strikes first.

## Educator controls

Educators set up Coach Whiskers for all of their students in the **Gym Class coach** panel of the Educator Dashboard (`/manage/`):

| Setting | Effect |
|---------|--------|
| Age group | "Each student types their own age" (default), or one fixed tier; the age box is then hidden |
| Intensity | Lighter (×0.7), Standard, or Challenge (×1.25) reps and hold times |
| Rest between moves | The tier's own rest, or 5–60 seconds |
| Low impact for everyone | No jumping for any age (50+ never jump either way) |
| Students may skip | Off hides **Skip** while an exercise is running |
| Moves the coach may use | Untick moves to leave them out, taekwondo moves included; at least 3 gym moves without jumping must stay on. A taekwondo class short of its own moves borrows gym moves |
| Message | Up to 200 characters, read by the coach at the start of class |

`cleanCoachSettings` in `js/gym/coach.js` validates the settings for both the page and the server. `generateWorkout(age, seed, settings, style)` applies them to both the gym workout and the taekwondo class: if exclusions leave a tier with fewer than 3 of its own moves, it borrows other allowed moves with counts from the nearest tier that uses them, and replaces an excluded warm-up or cool-down.

`lib/gym.js` stores one row per educator (`gymCoach`, migration `015_gym_coach.sql`) and serves `GET /api/auth/gym/coach` (a student gets their educator's settings; a signed-in non-student gets their own, so an educator previews the class they set) plus `POST /gym/coach/update` and `/gym/coach/reset` for educators. The game loads the settings on sign-in and applies them right away when no class is running, otherwise when the class ends.

Students cannot open the arcade (`middleware.js`), so Gym Class also has its own page at `/gym/`, linked from the Educational Games tab. It runs the same game code.

## Move detection

`js/gym/moves.js` turns pose landmarks into reps. Each move has a detector with two thresholds (a "prep" pose and a "goal" pose); a rep counts on reaching the goal after the prep, which keeps tracking jitter from double counting. Two-sided moves (high knees, march, punches, side stretch) count each side. Holds (balance, T-arms, squat hold) count continuous seconds. Thresholds are relative to the player's torso, shoulders and legs, so no height calibration is needed.

The coach's demonstration poses come from the same module, and the tests feed those poses to the counters, so every move the coach shows is one the counter accepts.

Each exercise has a time limit (frozen while the player is out of view). Running out, or **Skip**, moves on with partial credit. Scoring is 10 points per rep or second plus 50 per finished exercise, with 1–3 stars by percent of the plan (3 stars from 95%, 2 from 75%).

## Camera and privacy

Camera capture and the MediaPipe pose worker live in `js/gym/tracker.js` and `js/gym/pose-worker.js`. Frames stay on the device; the stage is excluded from PostHog capture.

**Play without camera** runs the same class: the coach demonstrates on the big stage, and Space or the on-screen button counts a rep (hold it for holds).

## Playing locally

Run `python3 -m http.server 8765 --bind 127.0.0.1` from the repository and open `http://localhost:8765/nexus/#gym` or `http://localhost:8765/gym/`. Without the API, the default coach is used.

## Validation

`tests/gym-coach.test.cjs` covers saving, resetting and reading coach settings against an in-memory better-auth, that settings reach only the educator's own students, and that students and guests cannot change them. `tests/gym.test.cjs` covers educator settings in workout generation, taekwondo plans (bow to finish, only low kicks for 50+, no back-to-back kicks), age tiers, workout structure, no jumping for 50+, volume by age, seeded variety, scoring, and every detector against the coach's demo poses, standing still, wrong moves, tracking loss and stale samples. A browser run checked demo mode end to end and the camera flow with a fake camera and a stand-in pose worker. Rep accuracy with a real camera and real players has not been validated, for the gym workout or the taekwondo class.
