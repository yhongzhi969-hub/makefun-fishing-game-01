// Golden Hour at Gull Pond — all canvas drawing. Code-drawn art only, no image files.
import {
  ANGLER, BAITS, CANVAS, DOCK, FIGHT, GEAR, PHASE_BITE, PHASE_CASTING,
  PHASE_FIGHT, PHASE_WAITING, SCREEN_DAYEND, SCREEN_PLAY, SCREEN_TITLE, WATER_Y,
} from './config.js';
import { bait, clockLabel, dayValue, rodTip, snapLimit, timeFrac } from './world.js';
import { clamp, lerp } from './random.js';

function skyColours(t) {
  // Morning pale blue -> midday bright -> golden dusk.
  const stops = [
    { t: 0, top: '#8fc3e8', mid: '#cfe8f2', low: '#f6d9a0' },
    { t: 0.5, top: '#5aa9e6', mid: '#a8d8f0', low: '#e8f2c8' },
    { t: 1, top: '#5a4a86', mid: '#e8865a', low: '#ffc46b' },
  ];
  const a = t < 0.5 ? stops[0] : stops[1];
  const b = t < 0.5 ? stops[1] : stops[2];
  const f = t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5;
  const mix = (c1, c2) => {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
    const [r1, g1, b1] = p(c1);
    const [r2, g2, b2] = p(c2);
    return `rgb(${Math.round(lerp(r1, r2, f))},${Math.round(lerp(g1, g2, f))},${Math.round(lerp(b1, b2, f))})`;
  };
  return { top: mix(a.top, b.top), mid: mix(a.mid, b.mid), low: mix(a.low, b.low) };
}

function drawSky(ctx, world) {
  const t = timeFrac(world);
  const c = skyColours(t);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, c.top);
  g.addColorStop(0.55, c.mid);
  g.addColorStop(1, c.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS.width, WATER_Y);
  // Sun arcs across the sky through the day.
  const sx = lerp(180, 1100, t);
  const sy = 330 - Math.sin(t * Math.PI) * 230;
  const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 90);
  sg.addColorStop(0, 'rgba(255,244,200,0.95)');
  sg.addColorStop(0.35, 'rgba(255,214,120,0.55)');
  sg.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sx - 95, sy - 95, 190, 190);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sx, sy, 30, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + world.ambientT * (6 + i * 2)) % 1500) - 120;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 64, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 46, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48, cy + 7, 40, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far treeline.
  ctx.fillStyle = t > 0.8 ? '#3d3358' : '#4a6b4f';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= CANVAS.width; x += 40) {
    const h = 34 + Math.sin(x * 0.05 + 2) * 14 + Math.sin(x * 0.013) * 10;
    ctx.lineTo(x, WATER_Y - h);
  }
  ctx.lineTo(CANVAS.width, WATER_Y);
  ctx.closePath();
  ctx.fill();
  // Reeds at the far right bank.
  ctx.strokeStyle = t > 0.8 ? '#2c2740' : '#3f6b3a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i += 1) {
    const x = 1180 + i * 12;
    const sway = Math.sin(world.ambientT * 1.4 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.quadraticCurveTo(x + sway, WATER_Y - 40, x + sway * 1.6, WATER_Y - 66 - (i % 3) * 8);
    ctx.stroke();
  }
}

function drawWater(ctx, world) {
  const t = timeFrac(world);
  const g = ctx.createLinearGradient(0, WATER_Y, 0, CANVAS.height);
  g.addColorStop(0, t > 0.8 ? '#7a5a8a' : '#3f8fb5');
  g.addColorStop(0.4, '#2a6d8f');
  g.addColorStop(1, '#17455f');
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, CANVAS.width, CANVAS.height - WATER_Y);
  // Sun glitter on the water.
  ctx.fillStyle = 'rgba(255,220,140,0.20)';
  const sx = lerp(180, 1100, t);
  for (let i = 0; i < 14; i += 1) {
    const w = 30 + ((i * 37) % 90);
    const y = WATER_Y + 14 + i * 18;
    const x = sx + Math.sin(world.ambientT * 1.1 + i * 2.3) * 26 - w / 2;
    ctx.fillRect(x, y, w, 3);
  }
  // Wave lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row += 1) {
    const y = WATER_Y + 26 + row * 48;
    ctx.beginPath();
    for (let x = 0; x <= CANVAS.width; x += 16) {
      const yy = y + Math.sin(x * 0.02 + world.ambientT * 1.6 + row * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawDock(ctx, world) {
  // Posts.
  ctx.fillStyle = '#5d4126';
  for (const x of [DOCK.x0 + 8, DOCK.x1 - 16]) {
    ctx.fillRect(x, DOCK.y - 6, 14, 66);
  }
  // Planks.
  for (let i = 0; i < 8; i += 1) {
    const x = DOCK.x0 + i * DOCK.plank;
    ctx.fillStyle = i % 2 === 0 ? '#8a6238' : '#7d5732';
    ctx.fillRect(x, DOCK.y, DOCK.plank - 3, 18);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, DOCK.y + 14, DOCK.plank - 3, 4);
  }
  // A bucket and a tackle box on the dock.
  ctx.fillStyle = '#b8452e';
  ctx.fillRect(96, DOCK.y - 22, 26, 22);
  ctx.fillStyle = '#7a2c1c';
  ctx.fillRect(96, DOCK.y - 22, 26, 5);
  ctx.fillStyle = '#3f6b8a';
  ctx.fillRect(292, DOCK.y - 16, 34, 16);
  ctx.fillStyle = '#2c4d66';
  ctx.fillRect(292, DOCK.y - 16, 34, 4);
}

function drawAngler(ctx, world) {
  const x = world.anglerX;
  const y = DOCK.y;
  const f = world.facing;
  const fighting = world.phase === PHASE_FIGHT;
  const lean = fighting ? 0.22 * f : 0.06 * f;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  // Legs.
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(-9, -52, 8, 52);
  ctx.fillRect(3, -52, 8, 52);
  // Body: olive vest over a cream shirt.
  ctx.fillStyle = '#e8ddc0';
  ctx.fillRect(-16, -96, 32, 48);
  ctx.fillStyle = '#5c6e3f';
  ctx.fillRect(-16, -96, 32, 48);
  ctx.fillStyle = '#e8ddc0';
  ctx.fillRect(-4, -96, 8, 48);
  // Head and flat cap.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(0, -108, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a5d23';
  ctx.beginPath();
  ctx.arc(0, -112, 13, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(f > 0 ? 2 : -18, -114, 16, 4);
  // Arms reaching to the rod.
  ctx.strokeStyle = '#5c6e3f';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4 * f, -88);
  ctx.lineTo(30 * f, -104);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4 * f, -80);
  ctx.lineTo(26 * f, -92);
  ctx.stroke();
  ctx.restore();
  // Rod: from the hands up and out over the water.
  const tip = rodTip(world);
  const hand = { x: x + 30 * f, y: y - 100 };
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hand.x - 14 * f, hand.y + 14);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c0c8d0';
  ctx.beginPath();
  ctx.arc(hand.x - 4 * f, hand.y + 2, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawFishShape(ctx, fish, alpha = 1) {
  const sp = fish.species;
  const s = fish.size / 26;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(fish.x, fish.y);
  ctx.scale(fish.dir * s, s);
  // Tail.
  ctx.fillStyle = sp.colour;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-30, -11);
  ctx.lineTo(-30, 11);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly.
  ctx.fillStyle = sp.belly;
  ctx.beginPath();
  ctx.ellipse(2, 4, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dorsal fin.
  ctx.fillStyle = sp.colour;
  ctx.beginPath();
  ctx.moveTo(-6, -10);
  ctx.lineTo(4, -18);
  ctx.lineTo(12, -9);
  ctx.closePath();
  ctx.fill();
  // Species pattern.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  if (sp.pattern === 'stripes') {
    for (const px of [-12, -4, 4]) ctx.fillRect(px, -9, 3, 16);
  } else if (sp.pattern === 'spot') {
    ctx.beginPath();
    ctx.arc(-2, -2, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (sp.pattern === 'spots') {
    for (const [px, py] of [[-12, -4], [-2, 2], [8, -5], [12, 3]]) {
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        ctx.beginPath();
        ctx.arc(-14 + c * 8, -4 + r * 5, 4, 0, Math.PI);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'whiskers') {
    ctx.strokeStyle = 'rgba(20,16,24,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(24, 2);
    ctx.quadraticCurveTo(34, 6, 40, 2);
    ctx.moveTo(24, 4);
    ctx.quadraticCurveTo(33, 10, 38, 12);
    ctx.stroke();
  }
  // Eye.
  ctx.fillStyle = '#101418';
  ctx.beginPath();
  ctx.arc(16, -3, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLine(ctx, world) {
  const tip = rodTip(world);
  let end;
  if (world.phase === PHASE_FIGHT && world.hooked) {
    end = { x: world.hooked.fish.x, y: world.hooked.fish.y - 6 };
  } else if (world.phase === PHASE_WAITING || world.phase === PHASE_BITE) {
    end = { x: world.bobber.x, y: world.bobber.y };
  } else if (world.phase === PHASE_CASTING) {
    end = { x: world.bobber.x, y: world.bobber.y };
  } else {
    return;
  }
  const taut = world.phase === PHASE_FIGHT;
  ctx.strokeStyle = taut ? '#fff8e0' : 'rgba(255,248,224,0.75)';
  ctx.lineWidth = taut ? 2.4 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (taut) {
    ctx.lineTo(end.x, end.y);
  } else {
    const mx = (tip.x + end.x) / 2;
    const my = Math.max(tip.y, end.y) + 42;
    ctx.quadraticCurveTo(mx, my, end.x, end.y);
  }
  ctx.stroke();
  // Bobber.
  if (world.phase === PHASE_WAITING || world.phase === PHASE_BITE || world.phase === PHASE_CASTING) {
    const b = world.bobber;
    const dip = b.dip || 0;
    // Ripple rings.
    if (world.phase !== PHASE_CASTING) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 2; i += 1) {
        const r = 10 + ((world.ambientT * 22 + i * 16) % 34);
        ctx.globalAlpha = clamp(1 - r / 44, 0, 1) * 0.6;
        ctx.beginPath();
        ctx.ellipse(b.x, WATER_Y + 6, r, r * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#d23b2e';
    ctx.beginPath();
    ctx.arc(b.x, b.y - 4 + dip, 7, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f5f0e0';
    ctx.beginPath();
    ctx.arc(b.x, b.y + 2 + dip, 7, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#7a1f16';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y - 12 + dip);
    ctx.lineTo(b.x, b.y - 4 + dip);
    ctx.stroke();
  }
}

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(12,24,36,0.72)';
  ctx.fillRect(0, 0, CANVAS.width, 46);
  ctx.fillStyle = '#f5efdd';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Day ${world.day}`, 18, 24);
  ctx.fillText(`🕐 ${clockLabel(world)}`, 120, 24);
  ctx.fillText(`🪙 ${world.coins} coins`, 300, 24);
  ctx.fillText(`🎣 Creel: ${world.catches.length}`, 470, 24);
  ctx.fillText(`Bait: ${bait(world).name}`, 640, 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Day's worth: ${dayValue(world)} coins`, CANVAS.width - 18, 24);
  ctx.textAlign = 'left';
  // Controls hint.
  ctx.fillStyle = 'rgba(12,24,36,0.55)';
  ctx.fillRect(18, CANVAS.height - 34, 560, 24);
  ctx.fillStyle = '#e8e2cf';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('← → move · Space / click: cast · strike · hold to reel · B shop · M sound', 28, CANVAS.height - 22);
}

function drawTension(ctx, world) {
  if (world.phase !== PHASE_FIGHT || !world.hooked) return;
  if (world.shopOpen) return; // the shop covers this corner while open
  const h = world.hooked;
  const limit = snapLimit(world);
  const frac = clamp(h.tension / limit, 0, 1);
  const x = CANVAS.width / 2 - 190;
  const y = 66;
  ctx.fillStyle = 'rgba(12,24,36,0.72)';
  ctx.fillRect(x - 10, y - 10, 400, 96);
  ctx.fillStyle = '#f5efdd';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`${h.fish.species.name} — ${h.surge ? 'IT SURGES! Ease off!' : 'Reel steady…'}`, x, y + 6);
  // Tension bar.
  ctx.fillStyle = '#22303c';
  ctx.fillRect(x, y + 18, 380, 14);
  ctx.fillStyle = frac < 0.55 ? '#7fc76a' : frac < 0.8 ? '#e8b13a' : '#d23b2e';
  ctx.fillRect(x, y + 18, 380 * frac, 14);
  ctx.strokeStyle = '#f5efdd';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y + 18, 380, 14);
  ctx.fillStyle = '#f5efdd';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('LINE TENSION', x, y + 46);
  // Distance bar.
  const dfrac = clamp(1 - h.distance / FIGHT.escapeDistance, 0, 1);
  ctx.fillStyle = '#22303c';
  ctx.fillRect(x, y + 52, 380, 8);
  ctx.fillStyle = '#6ab3d8';
  ctx.fillRect(x, y + 52, 380 * dfrac, 8);
  ctx.fillText('DISTANCE TO THE DOCK →', x, y + 46 + 26);
  // Bite/fight "!" marker over the fish.
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', h.fish.x, h.fish.y - 34);
  ctx.textAlign = 'left';
}

function drawBiteAlert(ctx, world) {
  if (world.phase !== PHASE_BITE) return;
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  const pulse = 1 + Math.sin(world.ambientT * 16) * 0.12;
  ctx.save();
  ctx.translate(world.bobber.x, world.bobber.y - 66);
  ctx.scale(pulse, pulse);
  ctx.fillText('!', 0, 0);
  ctx.restore();
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('STRIKE!  (Space / click)', world.bobber.x, world.bobber.y - 92);
  ctx.textAlign = 'left';
}

function drawCatchCard(ctx, world) {
  if (!world.lastCatch || world.lastCatchT <= 0) return;
  const c = world.lastCatch;
  const x = CANVAS.width - 330;
  const y = 66;
  ctx.fillStyle = 'rgba(20,32,20,0.88)';
  ctx.fillRect(x, y, 312, 108);
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 312, 108);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('CAUGHT!', x + 16, y + 26);
  ctx.fillStyle = '#f5efdd';
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`${c.species.name} — ${c.weight.toFixed(1)} kg`, x + 16, y + 52);
  ctx.fillText(`Worth ${c.value} coins · ${c.hour}`, x + 16, y + 76);
  ctx.fillStyle = '#9fd68a';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Creel total: ${world.catches.length} fish`, x + 16, y + 98);
  // Little fish portrait.
  drawFishShape(ctx, { species: c.species, x: x + 262, y: y + 58, dir: 1, size: 26 }, 1);
}

function drawToast(ctx, world) {
  if (!world.message || world.messageT <= 0) return;
  ctx.font = '18px Georgia, serif';
  const w = ctx.measureText(world.message).width + 36;
  ctx.fillStyle = 'rgba(12,24,36,0.78)';
  ctx.fillRect((CANVAS.width - w) / 2, CANVAS.height - 78, w, 34);
  ctx.fillStyle = '#f5efdd';
  ctx.textAlign = 'center';
  ctx.fillText(world.message, CANVAS.width / 2, CANVAS.height - 61);
  ctx.textAlign = 'left';
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(14,26,38,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#c8a86a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawShop(ctx, world) {
  if (!world.shopOpen) return;
  // At dusk the shop sits beside the day's catch log instead of over it.
  const compact = world.screen === SCREEN_DAYEND;
  const x = compact ? 770 : 330;
  const y = 120;
  const w = compact ? 450 : 620;
  const h = 470;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#ffd98a';
  ctx.font = compact ? 'bold 20px Georgia, serif' : 'bold 24px Georgia, serif';
  ctx.fillText('🛒 Gull Pond Tackle Shop', x + 24, y + 38);
  ctx.fillStyle = '#f5efdd';
  ctx.font = compact ? '14px Georgia, serif' : '15px Georgia, serif';
  ctx.fillText(`Your coins: ${world.coins}   (press B to close, 1–5 to buy)`, x + 24, y + 64);
  let rowY = y + 96;
  const items = [...BAITS, ...GEAR];
  items.forEach((item, i) => {
    const owned = BAITS.some((b) => b.id === item.id)
      ? world.baitId === item.id
      : world.gear[item.id];
    ctx.fillStyle = owned ? '#9fd68a' : '#f5efdd';
    ctx.font = compact ? 'bold 16px Georgia, serif' : 'bold 17px Georgia, serif';
    ctx.fillText(`${i + 1}. ${item.name} — ${item.price === 0 ? 'free' : `${item.price} coins`}${owned ? '  ✓ yours' : ''}`, x + 24, rowY);
    ctx.fillStyle = '#c9c2ab';
    ctx.font = compact ? '13px Georgia, serif' : '14px Georgia, serif';
    const desc = compact && item.desc.length > 52 ? item.desc.slice(0, 52) + '…' : item.desc;
    ctx.fillText(desc, x + 44, rowY + 20);
    rowY += 52;
  });
  ctx.fillStyle = '#c9c2ab';
  ctx.font = compact ? '13px Georgia, serif' : '14px Georgia, serif';
  ctx.fillText('Better bait brings bigger fish. The Sturdy Rod forgives hard reeling;', x + 24, rowY + 8);
  ctx.fillText('Braided Line holds more tension before it snaps.', x + 24, rowY + 30);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10,20,34,0.45)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('Golden Hour', CANVAS.width / 2, 180);
  ctx.fillText('at Gull Pond', CANVAS.width / 2, 252);
  ctx.fillStyle = '#f5efdd';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('A quiet day of fishing. Cast, wait for the bite, and mind the line.', CANVAS.width / 2, 306);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Move with ← → · cast with Space or a click on the water', CANVAS.width / 2, 348);
  ctx.fillText('Strike when the bobber plunges · hold Space to reel, ease off when it surges', CANVAS.width / 2, 376);
  ctx.fillText('Sell the day’s catch at dusk — the shop opens when the light goes.', CANVAS.width / 2, 404);
  const blink = Math.sin(world.ambientT * 3) > 0;
  if (blink) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('Press Enter or click to start Day 1', CANVAS.width / 2, 470);
  }
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#c9c2ab';
  ctx.fillText('An original game — no licences, no borrowed art, no network. Best with sound on (M to mute).', CANVAS.width / 2, 660);
  ctx.textAlign = 'left';
}

function drawDayEnd(ctx, world) {
  ctx.fillStyle = 'rgba(10,18,30,0.55)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  // Narrower when the shop is open beside it, so the two panels never overlap.
  const x = world.shopOpen ? 60 : 190;
  const y = 84;
  const w = world.shopOpen ? 680 : 900;
  const h = 560;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#ffd98a';
  ctx.font = world.shopOpen ? 'bold 26px Georgia, serif' : 'bold 30px Georgia, serif';
  ctx.fillText(`Dusk on Day ${world.day} — the day’s catch`, x + 32, y + 48);
  ctx.fillStyle = '#f5efdd';
  ctx.font = '17px Georgia, serif';
  const total = world.catches.length;
  if (total === 0) {
    ctx.fillText('Not a single bite landed today. The pond keeps its secrets — try new bait tomorrow.', x + 32, y + 96);
  } else {
    // Catch log table.
    const colFish = x + 130;
    const colWeight = world.shopOpen ? x + 330 : x + 380;
    const colWorth = world.shopOpen ? x + 440 : x + 500;
    const colIcon = x + w - 70;
    ctx.fillText('TIME', x + 32, y + 92);
    ctx.fillText('FISH', colFish, y + 92);
    ctx.fillText('WEIGHT', colWeight, y + 92);
    ctx.fillText('WORTH', colWorth, y + 92);
    ctx.strokeStyle = 'rgba(245,239,221,0.35)';
    ctx.beginPath();
    ctx.moveTo(x + 32, y + 102);
    ctx.lineTo(x + w - 32, y + 102);
    ctx.stroke();
    let rowY = y + 130;
    const shown = world.catches.slice(0, 9);
    for (const c of shown) {
      ctx.fillStyle = '#f5efdd';
      ctx.fillText(c.hour, x + 32, rowY);
      ctx.fillText(c.species.name, colFish, rowY);
      ctx.fillText(`${c.weight.toFixed(1)} kg`, colWeight, rowY);
      ctx.fillText(`${c.value} coins`, colWorth, rowY);
      drawFishShape(ctx, { species: c.species, x: colIcon, y: rowY - 4, dir: 1, size: 20 }, 1);
      rowY += 30;
    }
    if (world.catches.length > 9) {
      ctx.fillStyle = '#c9c2ab';
      ctx.fillText(`…and ${world.catches.length - 9} more`, x + 32, rowY);
      rowY += 30;
    }
    rowY += 8;
    ctx.strokeStyle = 'rgba(245,239,221,0.35)';
    ctx.beginPath();
    ctx.moveTo(x + 32, rowY);
    ctx.lineTo(x + w - 32, rowY);
    ctx.stroke();
    rowY += 30;
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(`Caught: ${total} fish · earned ${world.dayEarned} coins · spent ${world.daySpent} coins`, x + 32, rowY);
    rowY += 32;
    const best = world.catches.reduce((a, b) => (b.value > a.value ? b : a), world.catches[0]);
    ctx.fillText(`The day was worth ${dayValue(world)} coins.`, x + 32, rowY);
    ctx.fillStyle = '#9fd68a';
    ctx.fillText(`Best catch: ${best.species.name}, ${best.weight.toFixed(1)} kg (${best.value} coins).`, x + 32, rowY + 30);
    if (world.lost.snapped + world.lost.escaped > 0) {
      ctx.fillStyle = '#e8a13a';
      ctx.font = '15px Georgia, serif';
      ctx.fillText(`Lost: ${world.lost.snapped} snapped lines, ${world.lost.escaped} escapes, ${world.lost.missed} missed strikes.`, x + 32, rowY + 58);
    }
  }
  const blink = Math.sin(world.ambientT * 3) > 0;
  if (blink) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press Enter for Day ' + (world.day + 1) + '  ·  B opens the shop', x + w / 2, y + h - 24);
    ctx.textAlign = 'left';
  }
}

export function render(ctx, world) {
  ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
  drawSky(ctx, world);
  drawWater(ctx, world);
  // Fish swim under the water surface, above the water fill.
  for (const fish of world.fish) {
    if (fish.state === 'hooked') continue;
    const depthAlpha = clamp(1.15 - (fish.y - WATER_Y) / 260, 0.35, 0.85);
    drawFishShape(ctx, fish, depthAlpha);
  }
  drawDock(ctx, world);
  drawAngler(ctx, world);
  // Hooked fish splashes at the surface.
  if (world.phase === PHASE_FIGHT && world.hooked) {
    const f = world.hooked.fish;
    drawFishShape(ctx, f, 1);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i += 1) {
      const r = 12 + ((world.ambientT * 40 + i * 22) % 40);
      ctx.globalAlpha = clamp(1 - r / 52, 0, 1);
      ctx.beginPath();
      ctx.ellipse(f.x, WATER_Y + 4, r, r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  drawLine(ctx, world);
  if (world.screen === SCREEN_PLAY) {
    drawHud(ctx, world);
    drawTension(ctx, world);
    drawBiteAlert(ctx, world);
    drawCatchCard(ctx, world);
    drawToast(ctx, world);
    drawShop(ctx, world);
  } else if (world.screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
  } else if (world.screen === SCREEN_DAYEND) {
    drawHud(ctx, world);
    drawDayEnd(ctx, world);
    drawShop(ctx, world);
  }
}
