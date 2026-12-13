// Golden Hour at Gull Pond — staged screenshot scenes.
// Each scene plays the real rules forward from a fresh seeded world with a simple
// autopilot (cast to a good spot, strike on the bite, reel when the line allows),
// so every screenshot is a frame the game itself really reaches.
import { PHASE_BITE, PHASE_FIGHT, PHASE_IDLE, SCREEN_DAYEND, SCREEN_PLAY, SCREEN_TITLE, STEP } from './config.js';
import { buy, cast, endDay, startDay, stepWorld, strike } from './world.js';

const SAMPLE = STEP;
const START_SECONDS = 6;
const CAST_SECONDS = 4;

/** Reel while the line is slack enough; ease off when it tightens or the fish surges. */
function fightPolicy(world) {
  const h = world.hooked;
  if (!h) return false;
  return h.tension < 0.55 && !h.surge;
}

function run(world, seconds, drive) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const input = { move: 0, reel: false, reelTick: false, strike: false };
    if (drive) drive(world, input);
    stepWorld(world, SAMPLE, input);
  }
}

/**
 * Stage the named scene and return the screen the renderer should draw.
 * Names: start | cast | fight | dayend. Anything else is start.
 */
export function stageShot(name, world) {
  if (name === 'cast') {
    world.screen = SCREEN_PLAY;
    startDay(world);
    // Play a few seconds so fish spread out and the light settles.
    run(world, START_SECONDS);
    cast(world, 880);
    run(world, CAST_SECONDS, (w, input) => {
      if (w.phase === PHASE_BITE) strike(w);
      if (w.phase === PHASE_FIGHT) input.reel = fightPolicy(w);
    });
    // If the autopilot already hooked a fish, keep the bobber scene instead:
    // re-stage cleanly so this shot always shows line + bobber + fish near it.
    if (world.phase === PHASE_FIGHT || world.phase === PHASE_IDLE) {
      startDay(world);
      run(world, START_SECONDS);
      cast(world, 880);
      run(world, 4);
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'fight') {
    world.screen = SCREEN_PLAY;
    startDay(world);
    run(world, START_SECONDS);
    cast(world, 900);
    // Wait for the bite, strike it, then stop MID-FIGHT: the shot must show
    // the fish on the end of the line with the tension meter live, not the
    // catch card that follows a landed fish.
    let waited = 0;
    while (world.phase !== PHASE_FIGHT && waited < 60) {
      run(world, 0.5, (w, input) => {
        if (w.phase === PHASE_BITE) strike(w);
      });
      waited += 0.5;
    }
    run(world, 2.6, (w, input) => {
      if (w.phase === PHASE_FIGHT) input.reel = fightPolicy(w);
      if (w.phase === PHASE_BITE) strike(w);
    });
    // If that fish was already landed or lost, run one more quick fight
    // and stop even earlier, while the line is still taut.
    if (world.phase !== PHASE_FIGHT) {
      cast(world, 900);
      waited = 0;
      while (world.phase !== PHASE_FIGHT && waited < 60) {
        run(world, 0.5, (w, input) => {
          if (w.phase === PHASE_BITE) strike(w);
        });
        waited += 0.5;
      }
      run(world, 1.8, (w, input) => {
        if (w.phase === PHASE_FIGHT) input.reel = fightPolicy(w);
      });
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dayend') {
    world.screen = SCREEN_PLAY;
    startDay(world);
    // Give the angler a head start so the shop is affordable.
    world.coins = 40;
    // Fish the whole day on autopilot: cast, strike, reel, repeat.
    const steps = Math.round(150 / SAMPLE);
    for (let i = 0; i < steps; i += 1) {
      const input = { move: 0, reel: false, reelTick: false, strike: false };
      if (world.phase === PHASE_IDLE && !world.shopOpen) cast(world, 700 + (i % 5) * 60);
      if (world.phase === PHASE_BITE) strike(world);
      if (world.phase === PHASE_FIGHT) input.reel = fightPolicy(world);
      stepWorld(world, SAMPLE, input);
      if (world.screen === SCREEN_DAYEND) break;
    }
    if (world.screen !== SCREEN_DAYEND) endDay(world);
    // Buy one piece of gear so the shop shows a purchase as well as the log.
    if (world.coins >= 12) buy(world, 'spinner');
    return { screen: SCREEN_DAYEND };
  }
  // start: title over a living pond, with the start line showing.
  world.screen = SCREEN_TITLE;
  run(world, START_SECONDS);
  world.ambientT = 1.0;
  return { screen: SCREEN_TITLE };
}
