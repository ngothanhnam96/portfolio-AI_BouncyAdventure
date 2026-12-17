// Escape anything a player typed (their name) before it goes into markup.

const MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function esc(text) {
  return String(text ?? "").replace(/[&<>"']/g, (ch) => MAP[ch]);
}

/** A player name: trimmed, single spaces, no control characters, at most 16 characters. */
export function cleanName(text) {
  return [...String(text ?? "").replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim()].slice(0, 16).join("");
}
