// Keyboard, on-screen buttons and gamepads, merged into one held-keys record each step.

const keys = new Set();
const touch = { left: false, right: false, jump: false, down: false };

const MAP = {
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  ArrowUp: "jump", KeyW: "jump", Space: "jump", KeyZ: "jump", KeyK: "jump",
  ArrowDown: "down", KeyS: "down",
};

export function bindKeyboard(target, isPlaying) {
  target.addEventListener("keydown", (e) => {
    const k = MAP[e.code];
    if (!k || !isPlaying() || e.target.tagName === "INPUT") return;
    keys.add(k);
    e.preventDefault();
  });
  target.addEventListener("keyup", (e) => {
    const k = MAP[e.code];
    if (k) keys.delete(k);
  });
  window.addEventListener("blur", () => keys.clear());
}

/** On-screen buttons: each element with data-key="left|right|jump|down". */
export function bindTouch(root) {
  for (const b of root.querySelectorAll("[data-key]")) {
    const k = b.dataset.key;
    const on = (e) => {
      e.preventDefault();
      touch[k] = true;
      b.classList.add("down");
      try { b.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    };
    const off = () => {
      touch[k] = false;
      b.classList.remove("down");
    };
    b.addEventListener("pointerdown", on);
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(ev, off);
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  }
}

function pad() {
  const out = { left: false, right: false, jump: false, down: false, start: false };
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const g of pads) {
    if (!g) continue;
    const ax = g.axes[0] ?? 0;
    const ay = g.axes[1] ?? 0;
    const btn = (i) => Boolean(g.buttons[i]?.pressed);
    out.left ||= ax < -0.4 || btn(14);
    out.right ||= ax > 0.4 || btn(15);
    out.down ||= ay > 0.6 || btn(13);
    out.jump ||= btn(0) || btn(1) || btn(12);
    out.start ||= btn(9);
  }
  return out;
}

export function readInput() {
  const g = pad();
  return {
    left: keys.has("left") || touch.left || g.left,
    right: keys.has("right") || touch.right || g.right,
    jump: keys.has("jump") || touch.jump || g.jump,
    down: keys.has("down") || touch.down || g.down,
    start: g.start,
  };
}

export function clearInput() {
  keys.clear();
  for (const k of Object.keys(touch)) touch[k] = false;
}
