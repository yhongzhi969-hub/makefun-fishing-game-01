// Golden Hour at Gull Pond — the world: one fishing day, its fish, line and ledger.
// Pure simulation: no drawing and no DOM here, so the screenshot stager can drive it.
import {
  ANGLER, BAITS, BITE_WINDOW, CANVAS, CAST, DAY_END_HOUR, DAY_LENGTH,
  DAY_START_HOUR, DOCK, FIGHT, GEAR, NIBBLE_TIME, PHASE_BITE, PHASE_CASTING,
  PHASE_FIGHT, PHASE_IDLE, PHASE_WAITING, ROD_TIP_OFFSET, SCREEN_DAYEND,
  SCREEN_PLAY, SCREEN_TITLE, SPECIES, WATER_Y,
} from './config.js';
import { clamp, makeRng, pick, range } from './random.js';

const FISH_COUNT = 7;
const INTEREST_RADIUS = 380;
const INTEREST_CHECK = 0.5;

function spawnWeights(rng, timeFrac, baitId) {
  // Dusk favours Moonfin Trout; Old Whiskers only stirs late, or for a spinner.
  return SPECIES.map((sp) => {
    let w = sp.rarity === 'common' ? 3 : sp.rarity === 'uncommon' ? 1.4 : 0.25;
    if (sp.id === 'moonfin-trout') w *= 0.6 + timeFrac * 1.6;
    if (sp.id === 'old-whiskers') {
      w *= timeFrac > 0.65 ? 2.2 : 0.25;
      if (baitId === 'spinner') w *= 2.0;
    }
    return w;
  });
}

function weightedPick(rng, items, weights) {
  let total = 0;
  for (const w of weights) total += w;
  let roll = rng() * total;
  for (let i = 0; i < items.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    screen: SCREEN_TITLE,
    day: 1,
    time: 0, // seconds into the day
    coins: 0,
    dayEarned: 0,
    daySpent: 0,
    phase: PHASE_IDLE,
    anglerX: 190,
    facing: 1,
    bobber: { x: 0, y: WATER_Y, vx: 0, vy: 0, dip: 0 },
    castFrom: { x: 0, y: 0 },
    castTargetX: 0,
    castT: 0,
    fish: [],
    curious: null, // fish approaching the bobber
    nibbleT: 0,
    biteT: 0,
    hooked: null, // { fish, distance, tension, surge, surgeT }
    catches: [],
    lost: { snapped: 0, escaped: 0, missed: 0 },
    lastCatch: null, // { species, weight, value } shown on the catch card
    lastCatchT: 0,
    message: '',
    messageT: 0,
    shopOpen: false,
    baitId: 'crumbs',
    gear: { 'sturdy-rod': false, 'braided-line': false },
    interestT: 0,
    events: [],
    ambientT: 0,
  };
  spawnFish(world, FISH_COUNT);
  return world;
}

export function clockHour(world) {
  return DAY_START_HOUR + (DAY_END_HOUR - DAY_START_HOUR) * (world.time / DAY_LENGTH);
}

export function clockLabel(world) {
  const h = clockHour(world);
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  const ampm = hh < 12 ? 'AM' : 'PM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${ampm}`;
}

export function timeFrac(world) {
  return clamp(world.time / DAY_LENGTH, 0, 1);
}

export function rodTip(world) {
  return { x: world.anglerX + ROD_TIP_OFFSET.x * world.facing, y: DOCK.y + ROD_TIP_OFFSET.y };
}

export function bait(world) {
  return BAITS.find((b) => b.id === world.baitId) ?? BAITS[0];
}

export function snapLimit(world) {
  return world.gear['braided-line'] ? 1.25 : 1;
}

export function dayValue(world) {
  return world.dayEarned - world.daySpent;
}

function makeFish(world, species) {
  const rng = world.rng;
  const depth = WATER_Y + 26 + species.depth * 190 + range(rng, -14, 14);
  return {
    species,
    x: range(rng, 380, CANVAS.width - 60),
    y: depth,
    baseY: depth,
    dir: rng() < 0.5 ? -1 : 1,
    speed: species.speed * range(rng, 0.7, 1.3),
    wobble: range(rng, 0, Math.PI * 2),
    wobbleSpeed: range(rng, 1.2, 2.4),
    weight: range(rng, species.minW, species.maxW),
    state: 'swim',
    size: 14 + species.maxW * 6,
  };
}

function spawnFish(world, count) {
  const weights = spawnWeights(world.rng, timeFrac(world), world.baitId);
  for (let i = 0; i < count; i += 1) {
    world.fish.push(makeFish(world, weightedPick(world.rng, SPECIES, weights)));
  }
}

function keepStocked(world) {
  const swimming = world.fish.filter((f) => f.state === 'swim' || f.state === 'curious' || f.state === 'nibble').length;
  if (swimming < FISH_COUNT && world.rng() < 0.02) {
    const weights = spawnWeights(world.rng, timeFrac(world), world.baitId);
    world.fish.push(makeFish(world, weightedPick(world.rng, SPECIES, weights)));
  }
  // Drop fish that fled far off-screen.
  world.fish = world.fish.filter((f) => f.x > -120 && f.x < CANVAS.width + 120);
}

function say(world, text, seconds = 2.6) {
  world.message = text;
  world.messageT = seconds;
}

export function startDay(world) {
  world.screen = SCREEN_PLAY;
  world.time = 0;
  world.dayEarned = 0;
  world.daySpent = 0;
  world.phase = PHASE_IDLE;
  world.catches = [];
  world.lost = { snapped: 0, escaped: 0, missed: 0 };
  world.lastCatch = null;
  world.hooked = null;
  world.curious = null;
  world.shopOpen = false;
  world.fish = [];
  spawnFish(world, FISH_COUNT);
  say(world, `Day ${world.day} — the pond is yours until dusk.`, 3.2);
}

export function endDay(world) {
  world.screen = SCREEN_DAYEND;
  world.phase = PHASE_IDLE;
  world.hooked = null;
  world.curious = null;
  world.shopOpen = true;
  world.events.push('dayend');
}

export function cast(world, targetX) {
  if (world.screen !== SCREEN_PLAY || world.phase !== PHASE_IDLE || world.shopOpen) return false;
  const tip = rodTip(world);
  world.castFrom = tip;
  world.castTargetX = clamp(targetX, CAST.minX, CAST.maxX);
  world.castT = 0;
  world.phase = PHASE_CASTING;
  world.bobber.x = tip.x;
  world.bobber.y = tip.y;
  world.events.push('cast');
  return true;
}

export function strike(world) {
  if (world.screen !== SCREEN_PLAY) return false;
  if (world.phase === PHASE_BITE && world.curious) {
    const fish = world.curious;
    fish.state = 'hooked';
    world.hooked = {
      fish,
      // The fish bolts on the hook: a real fight, several seconds of reeling.
      distance: 380 + 120 * fish.species.strength,
      tension: 0.25,
      surge: false,
      surgeT: range(world.rng, 1.2, 2.6),
    };
    world.phase = PHASE_FIGHT;
    world.curious = null;
    world.events.push('hook');
    return true;
  }
  return false;
}

export function buy(world, itemId) {
  const item = BAITS.find((b) => b.id === itemId) ?? GEAR.find((g) => g.id === itemId);
  if (!item || world.screen === SCREEN_TITLE) return false;
  if (BAITS.some((b) => b.id === itemId)) {
    if (world.baitId === itemId) { say(world, `${item.name} is already on the hook.`); return false; }
    if (world.coins < item.price) { say(world, `Not enough coins for ${item.name}.`); world.events.push('denied'); return false; }
    world.coins -= item.price;
    world.daySpent += item.price;
    world.baitId = itemId;
    say(world, `${item.name} on the hook!`);
    world.events.push('buy');
    return true;
  }
  if (world.gear[itemId]) { say(world, `You already own the ${item.name}.`); return false; }
  if (world.coins < item.price) { say(world, `Not enough coins for the ${item.name}.`); world.events.push('denied'); return false; }
  world.coins -= item.price;
  world.daySpent += item.price;
  world.gear[itemId] = true;
  say(world, `${item.name} bought!`);
  world.events.push('buy');
  return true;
}

function landCatch(world) {
  const { fish } = world.hooked;
  const value = Math.max(1, Math.round(fish.weight * fish.species.valuePerKg));
  const entry = { species: fish.species, weight: fish.weight, value, hour: clockLabel(world) };
  world.catches.push(entry);
  world.coins += value;
  world.dayEarned += value;
  world.lastCatch = entry;
  world.lastCatchT = 4;
  world.hooked = null;
  world.phase = PHASE_IDLE;
  world.fish = world.fish.filter((f) => f !== fish);
  world.events.push('catch');
  say(world, `Caught a ${entry.species.name} — ${entry.weight.toFixed(1)} kg, ${value} coins!`, 3);
}

function loseFish(world, how) {
  const fish = world.hooked.fish;
  fish.state = 'swim';
  fish.x = clamp(fish.x + 160 * (world.rng() < 0.5 ? -1 : 1), 380, CANVAS.width - 40);
  if (how === 'snap') {
    world.lost.snapped += 1;
    world.events.push('snap');
    say(world, 'The line snapped! Too much tension.', 3);
  } else {
    world.lost.escaped += 1;
    world.events.push('escape');
    say(world, 'It slipped away… let the line go slack next time.', 3);
  }
  world.hooked = null;
  world.phase = PHASE_IDLE;
}

function stepFish(world, dt) {
  for (const fish of world.fish) {
    if (fish.state === 'hooked') continue;
    fish.wobble += fish.wobbleSpeed * dt;
    if (fish.state === 'curious' || fish.state === 'nibble') {
      // Swim toward the bobber.
      const dx = world.bobber.x - fish.x;
      fish.dir = dx >= 0 ? 1 : -1;
      fish.x += fish.dir * fish.speed * 1.6 * dt;
      fish.y += (WATER_Y + 30 - fish.y) * dt * 1.5;
    } else {
      fish.x += fish.dir * fish.speed * dt;
      fish.y = fish.baseY + Math.sin(fish.wobble) * 9;
      if (fish.x < 380) { fish.x = 380; fish.dir = 1; }
      if (fish.x > CANVAS.width - 40) { fish.x = CANVAS.width - 40; fish.dir = -1; }
    }
  }
}

function maybeInterest(world, dt) {
  if (world.phase !== PHASE_WAITING || world.curious) return;
  world.interestT -= dt;
  if (world.interestT > 0) return;
  world.interestT = INTEREST_CHECK;
  let best = null;
  let bestD = Infinity;
  for (const fish of world.fish) {
    if (fish.state !== 'swim') continue;
    const d = Math.hypot(fish.x - world.bobber.x, fish.y - world.bobber.y);
    if (d < INTEREST_RADIUS && d < bestD) { best = fish; bestD = d; }
  }
  if (!best) return;
  const like = bait(world).likes[best.species.id] ?? 1;
  const rarity = best.species.rarity === 'legendary' ? 0.35 : best.species.rarity === 'uncommon' ? 0.7 : 1;
  if (world.rng() < 0.6 * like * rarity) {
    best.state = 'curious';
    world.curious = best;
    world.nibbleT = NIBBLE_TIME;
  }
}

function stepFight(world, dt, input) {
  const h = world.hooked;
  const fish = h.fish;
  const rodSlow = world.gear['sturdy-rod'] ? 0.7 : 1;
  // Surges come and go.
  h.surgeT -= dt;
  if (h.surgeT <= 0) {
    h.surge = !h.surge;
    h.surgeT = h.surge ? range(world.rng, 0.7, 1.4) : range(world.rng, 1.0, 2.4);
  }
  const reeling = input.reel;
  if (reeling) {
    h.distance -= FIGHT.reelSpeed * dt;
    h.tension += FIGHT.tensionReel * rodSlow * dt;
  }
  if (h.surge) {
    h.distance += FIGHT.surgePull * fish.species.strength * dt;
    h.tension += FIGHT.tensionSurge * fish.species.strength * 0.5 * dt;
  } else {
    h.distance += FIGHT.fishPull * fish.species.strength * 0.4 * dt;
  }
  if (!reeling && !h.surge) h.tension -= FIGHT.tensionRelief * dt;
  h.tension = clamp(h.tension, 0, 2);
  // The hooked fish thrashes near the bobber's depth, splashing at the surface when close.
  fish.x = clamp(world.bobber.x + Math.sin(world.ambientT * 6) * 26 + (h.distance > 200 ? 40 : 0), 400, CANVAS.width - 30);
  fish.y = WATER_Y + 26 + Math.sin(world.ambientT * 9) * 10;
  fish.dir = fish.x < world.bobber.x ? 1 : -1;
  if (input.reelTick) world.events.push('reelTick');
  if (h.tension >= snapLimit(world)) { loseFish(world, 'snap'); return; }
  if (h.distance >= FIGHT.escapeDistance) { loseFish(world, 'escape'); return; }
  if (h.distance <= FIGHT.catchDistance) landCatch(world);
}

/** Advance the world one fixed step. `input` is { move, reel, reelTick, strike }. */
export function stepWorld(world, dt, input) {
  world.ambientT += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.lastCatchT > 0) world.lastCatchT -= dt;
  stepFish(world, dt);
  keepStocked(world);

  if (world.screen !== SCREEN_PLAY) return;

  world.time += dt;
  if (world.time >= DAY_LENGTH) { endDay(world); return; }

  // Move along the dock (idle only).
  if (world.phase === PHASE_IDLE) {
    world.anglerX = clamp(world.anglerX + input.move * ANGLER.speed * dt, ANGLER.minX, ANGLER.maxX);
    if (input.move !== 0) world.facing = input.move > 0 ? 1 : -1;
  }

  switch (world.phase) {
    case PHASE_CASTING: {
      world.castT += dt / CAST.flightTime;
      const t = clamp(world.castT, 0, 1);
      const from = world.castFrom;
      const tx = world.castTargetX;
      world.bobber.x = from.x + (tx - from.x) * t;
      // A simple arc: up, then down into the water.
      const arc = Math.sin(t * Math.PI) * 150;
      world.bobber.y = from.y + (WATER_Y - from.y) * t - arc;
      if (t >= 1) {
        world.bobber.y = WATER_Y + 4;
        world.phase = PHASE_WAITING;
        world.interestT = 0.4;
        world.events.push('splash');
      }
      break;
    }
    case PHASE_WAITING: {
      world.bobber.y = WATER_Y + 4 + Math.sin(world.ambientT * 2.2) * 3;
      world.bobber.dip = 0;
      maybeInterest(world, dt);
      if (world.curious) {
        const fish = world.curious;
        if (fish.state === 'curious' && Math.abs(fish.x - world.bobber.x) < 26) {
          fish.state = 'nibble';
          world.events.push('nibble');
        }
        if (fish.state === 'nibble') {
          world.nibbleT -= dt;
          world.bobber.dip = 6 + Math.sin(world.ambientT * 14) * 3;
          if (world.nibbleT <= 0) {
            world.phase = PHASE_BITE;
            world.biteT = BITE_WINDOW;
            world.bobber.dip = 14;
            world.events.push('bite');
          }
        }
      }
      break;
    }
    case PHASE_BITE: {
      world.biteT -= dt;
      world.bobber.dip = 14 + Math.sin(world.ambientT * 20) * 3;
      world.bobber.y = WATER_Y + 12;
      if (input.strike) strike(world);
      else if (world.biteT <= 0) {
        const fish = world.curious;
        if (fish) { fish.state = 'swim'; fish.x += 120 * (world.rng() < 0.5 ? -1 : 1); }
        world.curious = null;
        world.lost.missed += 1;
        world.phase = PHASE_WAITING;
        world.interestT = 1.2;
        say(world, 'Too slow — it took the bait and left.', 2.2);
      }
      break;
    }
    case PHASE_FIGHT: {
      stepFight(world, dt, input);
      break;
    }
    default:
      break;
  }
}
