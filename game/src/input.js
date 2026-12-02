// Keyboard and mouse input, translated into game coordinates. The ship can be
// steered with WASD or the arrow keys, and it also eases toward the mouse when
// the mouse moves; holding Space or the mouse button fires. Every key press is
// also exposed as a one-frame "pressed" edge for menus and single actions.

import { KEYS, VIEW_W, VIEW_H } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: VIEW_W / 2, y: VIEW_H * 0.75, down: false, moved: false, active: false };

  function toGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
    const ox = (rect.width - VIEW_W * scale) / 2;
    const oy = (rect.height - VIEW_H * scale) / 2;
    return {
      x: (clientX - rect.left - ox) / scale,
      y: (clientY - rect.top - oy) / scale,
    };
  }

  function onKeyDown(e) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!held.has(e.code)) pressed.add(e.code);
    held.add(e.code);
  }

  function onKeyUp(e) {
    held.delete(e.code);
  }

  function onMouseMove(e) {
    const p = toGame(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.moved = true;
    mouse.active = true;
  }

  function onMouseDown(e) {
    const p = toGame(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.active = true;
    pressed.add('Mouse');
  }

  function onMouseUp() {
    mouse.down = false;
  }

  function onBlur() {
    held.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  const has = (list) => list.some((code) => held.has(code));
  const wasPressed = (list) => list.some((code) => pressed.has(code));

  return {
    mouse,
    get firing() { return has(KEYS.fire) || mouse.down; },
    get up() { return has(KEYS.up); },
    get down() { return has(KEYS.down); },
    get left() { return has(KEYS.left); },
    get right() { return has(KEYS.right); },
    get bombPressed() { return wasPressed(KEYS.bomb); },
    get pausePressed() { return wasPressed(KEYS.pause); },
    get mutePressed() { return wasPressed(KEYS.mute); },
    get restartPressed() { return wasPressed(KEYS.restart); },
    get startPressed() { return wasPressed(KEYS.start) || pressed.has('Mouse'); },
    get anyPressed() { return pressed.size > 0; },
    // Call once per frame after the game has read the edges.
    endFrame() { pressed.clear(); },
  };
}
