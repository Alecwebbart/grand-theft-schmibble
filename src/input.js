export function bindInput(el, act) {
  const keys = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down', Escape: 'pause', KeyP: 'pause' };
  addEventListener('keydown', e => {
    const a = keys[e.code]; if (!a || e.metaKey || e.ctrlKey) return;
    if (e.code === 'Space' && e.target.closest?.('button')) return;
    e.preventDefault(); if (!e.repeat) act(a);
  });
  // Swipes fire as soon as the finger has travelled far enough, so they feel instant.
  // The newest finger always wins, so quick two-thumb play never drops a move.
  let id = null, x = 0, y = 0;
  el.addEventListener('pointerdown', e => { id = e.pointerId; x = e.clientX; y = e.clientY; });
  addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x, dy = e.clientY - y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down')); id = null;
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerId === id) id = null; });
}
