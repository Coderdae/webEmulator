// Turns the PC screen into a trackpad for fingers, and passes a real mouse through.
//   slide = move · tap = click · tap then slide = drag · two-finger tap = right-click ·
//   three-finger tap = middle click · two-finger slide = scroll
const TAP_MS = 250, TAP_PX = 10;

export function attachPointer(stage, pc, speed = 1.5) {
  const touches = new Map();
  let start = 0, moved = 0, most = 0, lastTap = 0, dragging = false, scroll = 0;

  const click = n => { pc.button(n, true); setTimeout(() => pc.button(n, false), 70); };

  const down = e => {
    e.preventDefault();
    if (e.pointerType === "mouse") {
      // Locking lets the mouse keep moving past the screen edge, where the browser allows it.
      if (!document.pointerLockElement) { try { stage.requestPointerLock?.()?.catch?.(() => {}); } catch { /* unsupported */ } }
      pc.button(e.button === 2 ? 2 : e.button === 1 ? 1 : 0, true);
      return;
    }
    stage.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 1) {
      start = e.timeStamp; moved = 0; most = 1;
      if (e.timeStamp - lastTap < 300) { dragging = true; pc.button(0, true); }
    }
    most = Math.max(most, touches.size);
  };

  const move = e => {
    if (e.pointerType === "mouse") { pc.move(e.movementX, e.movementY); return; }
    const t = touches.get(e.pointerId);
    if (!t) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    t.x = e.clientX; t.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (most >= 2) {
      scroll += dy;
      if (Math.abs(scroll) > 24) { pc.wheel(Math.sign(scroll)); scroll = 0; }
    } else if (dragging || moved > TAP_PX || e.timeStamp - start > TAP_MS) {
      pc.move(dx * speed, dy * speed);
    }
  };

  const up = e => {
    if (e.pointerType === "mouse") { pc.button(e.button === 2 ? 2 : e.button === 1 ? 1 : 0, false); return; }
    if (!touches.delete(e.pointerId) || touches.size) return;
    const quick = e.type === "pointerup" && e.timeStamp - start < TAP_MS && moved < TAP_PX;
    if (dragging) { dragging = false; pc.button(0, false); lastTap = 0; }
    else if (quick && most === 1) { click(0); lastTap = e.timeStamp; }
    else if (quick && most === 2) click(2);
    else if (quick && most === 3) click(1);
  };

  const menu = e => e.preventDefault();
  const wheel = e => { e.preventDefault(); pc.wheel(-Math.sign(e.deltaY)); };
  const on = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, contextmenu: menu, wheel };
  for (const [k, f] of Object.entries(on)) stage.addEventListener(k, f, { passive: false });
  return () => {
    for (const [k, f] of Object.entries(on)) stage.removeEventListener(k, f);
    if (document.pointerLockElement === stage) document.exitPointerLock();
  };
}
