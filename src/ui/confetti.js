/**
 * Paper confetti for a good round: a few dozen coloured scraps that burst up from
 * behind the stars and tumble down the result card. CSS does the animation; this
 * only decides where each scrap starts and how it moves, so it can be tested.
 */

const COLORS = ["#ff6fa5", "#ffc93c", "#7ad1ff", "#a98bff", "#6fe0b0", "#ff9a5c"];

function hash01(i, salt) {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function confettiPieces(seed = 1, count = 36) {
  return Array.from({ length: count }, (_, i) => ({
    x: Math.round(hash01(i, seed) * 1000) / 10, // % across the card
    drift: Math.round((hash01(i, seed + 1) - 0.5) * 160), // px sideways
    spin: Math.round((hash01(i, seed + 2) - 0.5) * 900), // deg
    delay: Math.round(hash01(i, seed + 3) * 700) / 1000, // s
    fall: Math.round((1.8 + hash01(i, seed + 4) * 1.4) * 100) / 100, // s
    w: 6 + Math.round(hash01(i, seed + 5) * 6),
    h: 9 + Math.round(hash01(i, seed + 6) * 8),
    color: COLORS[i % COLORS.length],
    round: hash01(i, seed + 7) < 0.3,
  }));
}

export function confettiHtml(seed = 1, count = 36) {
  const bits = confettiPieces(seed, count).map((p) =>
    `<i style="left:${p.x}%;width:${p.w}px;height:${p.h}px;background:${p.color};--dx:${p.drift}px;--r:${p.spin}deg;animation-delay:${p.delay}s;animation-duration:${p.fall}s${p.round ? ";border-radius:50%" : ""}"></i>`).join("");
  return `<div class="confetti" aria-hidden="true">${bits}</div>`;
}
