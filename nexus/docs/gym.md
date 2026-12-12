# Gym Class

The Gym Class tab is a free, single-player camera workout. Coach Whiskers builds a workout from the player's age, shows each move with an animated demo, and counts reps and hold time from the camera.

## Age tiers

`js/gym/coach.js` maps the age (5–110, saved on the device under `nexus-gym-age`) to a tier:

| Tier | Ages | Main moves | Rest | Notes |
|------|------|-----------|------|-------|
| Little Movers | 5–7 | 4 | 15 s | Playful names (Star Jumps, Frog Squats), small counts |
| Junior Athletes | 8–11 | 5 | 12 s | Playful names, adds high knees and toe touches |
| Teen Training | 12–17 | 6 | 10 s | Standard names, adds a squat hold |
| Adult Fitness | 18–49 | 6 | 10 s | Highest volume |
| Active Living | 50–64 | 5 | 15 s | Low impact: no jumping |
| Gentle Movement | 65+ | 4 | 20 s | Low impact, chair squats, keep a chair nearby |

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

## Move detection

`js/gym/moves.js` turns pose landmarks into reps. Each move has a detector with two thresholds (a "prep" pose and a "goal" pose); a rep counts on reaching the goal after the prep, which keeps tracking jitter from double counting. Two-sided moves (high knees, march, punches, side stretch) count each side. Holds (balance, T-arms, squat hold) count continuous seconds. Thresholds are relative to the player's torso, shoulders and legs, so no height calibration is needed.

The coach's demonstration poses come from the same module, and the tests feed those poses to the counters, so every move the coach shows is one the counter accepts.

Each exercise has a time limit (frozen while the player is out of view). Running out, or **Skip**, moves on with partial credit. Scoring is 10 points per rep or second plus 50 per finished exercise, with 1–3 stars by percent of the plan.

## Camera and privacy

Camera capture and the MediaPipe pose worker live in `js/gym/tracker.js` and `js/gym/pose-worker.js`. Frames stay on the device; the stage is excluded from PostHog capture.

**Play without camera** runs the same class: the coach demonstrates on the big stage, and Space or the on-screen button counts a rep (hold it for holds).

## Playing locally

Run `python3 -m http.server 8765 --bind 127.0.0.1` from the repository and open `http://localhost:8765/nexus/#gym`.

## Validation

`tests/gym.test.cjs` covers age tiers, taekwondo plans (bow to finish, only low kicks for 50+, no back-to-back kicks), workout structure, no jumping for 50+, volume by age, seeded variety, scoring, and every detector against the coach's demo poses, standing still, wrong moves, tracking loss and stale samples. A browser run checked demo mode end to end and the camera flow with a fake camera and a stand-in pose worker. Rep accuracy with a real camera and real players has not been validated, for the gym workout or the taekwondo class.
