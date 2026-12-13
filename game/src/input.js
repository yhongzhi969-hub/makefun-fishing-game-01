// Keyboard and mouse input for Golden Hour at Gull Pond.
export function createInput(canvas) {
  const input = {
    move: 0, // -1, 0, 1 along the dock
    reel: false, // held while reeling
    strikeQueued: false, // a fresh press to strike / cast
    click: null, // { x, y } of the latest click, consumed by main
    keys: new Set(), // currently held keys, for movement and reeling
    pressed: [], // one-shot key presses, drained by main (never lost to a slow frame)
  };
  const keys = {};
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys[e.code] = true;
    input.keys.add(e.code);
    if (!input.pressed.includes(e.code)) input.pressed.push(e.code);
    if (e.code === 'Space') {
      input.strikeQueued = true;
      e.preventDefault();
    }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    input.keys.delete(e.code);
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
    input.keys.clear();
    input.reel = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
    input.strikeQueued = true;
  });
  canvas.addEventListener('mouseup', () => {
    input.reel = false;
  });
  canvas.addEventListener('mouseleave', () => {
    input.reel = false;
  });

  input.poll = () => {
    const left = keys.ArrowLeft || keys.KeyA;
    const right = keys.ArrowRight || keys.KeyD;
    input.move = (right ? 1 : 0) - (left ? 1 : 0);
    // Holding Space (or the mouse button) reels during a fight.
    input.reel = Boolean(keys.Space) || input._mouseHeld;
    return input;
  };
  // Track the held mouse button separately from the click point.
  input._mouseHeld = false;
  canvas.addEventListener('mousedown', () => { input._mouseHeld = true; });
  window.addEventListener('mouseup', () => { input._mouseHeld = false; });
  return input;
}
