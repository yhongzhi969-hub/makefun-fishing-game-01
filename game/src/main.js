// Golden Hour at Gull Pond — entry point: loop, screens, input wiring, sounds.
import { BAITS, CANVAS, GEAR, PHASE_BITE, PHASE_FIGHT, PHASE_IDLE, SCREEN_DAYEND, SCREEN_PLAY, SCREEN_TITLE, STEP, WATER_Y } from './config.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { buy, cast, createWorld, startDay, stepWorld, strike } from './world.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const world = createWorld(seed);
const input = createInput(canvas);

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function playEventSounds() {
  for (const ev of world.events) {
    if (ev === 'cast') sfx.cast();
    else if (ev === 'splash') sfx.splash();
    else if (ev === 'nibble') sfx.nibble();
    else if (ev === 'bite') { sfx.bite(); announce('A bite! Strike now!'); }
    else if (ev === 'hook') announce('Fish on! Reel it in.');
    else if (ev === 'catch') { sfx.catchFanfare(); announce(`Caught a ${world.lastCatch.species.name}.`); }
    else if (ev === 'snap') sfx.snap();
    else if (ev === 'escape') sfx.escape();
    else if (ev === 'buy') sfx.buy();
    else if (ev === 'denied') sfx.denied();
    else if (ev === 'dayend') sfx.dayEnd();
  }
  world.events.length = 0;
}

function handleClick(click) {
  if (!click) return;
  unlockAudio();
  if (world.screen === SCREEN_TITLE) { startDay(world); announce('Day 1. Cast with Space or a click on the water.'); return; }
  if (world.screen === SCREEN_DAYEND) {
    world.day += 1;
    startDay(world);
    return;
  }
  if (world.screen !== SCREEN_PLAY) return;
  if (world.shopOpen) return; // shop takes keys 1-5 while open
  if (world.phase === PHASE_BITE) { strike(world); return; }
  if (world.phase === PHASE_IDLE && click.y > WATER_Y - 40) cast(world, click.x);
}

function handleKeys() {
  // Drain the one-shot press queue (a tap shorter than one frame still counts).
  const pressed = input.pressed.splice(0);
  for (const code of pressed) {
    if (code === 'Enter') {
      if (world.screen === SCREEN_TITLE) startDay(world);
      else if (world.screen === SCREEN_DAYEND) { world.day += 1; startDay(world); }
    } else if (code === 'KeyB') {
      if (world.screen === SCREEN_PLAY || world.screen === SCREEN_DAYEND) {
        world.shopOpen = !world.shopOpen;
      }
    } else if (code === 'KeyM') {
      toggleMute();
    } else if (/^Digit[1-5]$/.test(code) && world.shopOpen) {
      const items = [...BAITS, ...GEAR];
      const item = items[Number(code.slice(5)) - 1];
      if (item) buy(world, item.id);
    }
  }
}

let reelTickT = 0;
let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  acc += dt;
  input.poll();
  handleKeys();
  const click = input.click;
  input.click = null;
  if (click) handleClick(click);
  // Keyboard Space: start, cast, or strike. A mouse press sets strikeQueued too,
  // but the click above already handled it, so skip when a click was pending.
  if (input.strikeQueued) {
    input.strikeQueued = false;
    if (!click) {
      unlockAudio();
      if (world.screen === SCREEN_TITLE) startDay(world);
      else if (world.screen === SCREEN_DAYEND) { world.day += 1; startDay(world); }
      else if (world.screen === SCREEN_PLAY && !world.shopOpen) {
        if (world.phase === PHASE_BITE) strike(world);
        else if (world.phase === PHASE_IDLE) cast(world, world.anglerX + 520);
      }
    }
  }
  while (acc >= STEP) {
    acc -= STEP;
    const stepInput = {
      move: input.move,
      reel: input.reel,
      reelTick: false,
      strike: false,
    };
    stepWorld(world, STEP, stepInput);
    if (world.phase === PHASE_FIGHT && input.reel) {
      reelTickT -= STEP;
      if (reelTickT <= 0) { reelTickT = 0.14; sfx.reelTick(); }
    }
    playEventSounds();
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}

const shot = params.get('shot');
if (shot) {
  // Screenshot mode: stage the scene deterministically, draw one frame, stop.
  stageShot(shot, world);
  render(ctx, world);
  document.title = `Golden Hour at Gull Pond — ${shot}`;
} else {
  document.title = 'Golden Hour at Gull Pond';
  requestAnimationFrame(frame);
}
