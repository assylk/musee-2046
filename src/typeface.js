// Shared typography + small vector marks for everything drawn on canvases
// (wall screens, terminals, labels, door plaques), so the in-world screens use
// the same design system as the HTML HUD: Audiowide for display, Roboto for
// reading, Anonymous Pro for readouts. Marks are drawn, never emoji/glyphs.

export const FONT = {
  display: 'Audiowide, "Roboto", sans-serif',
  ui: 'Roboto, system-ui, sans-serif',
  mono: '"Anonymous Pro", ui-monospace, Consolas, monospace',
};

/** Wait (max ~3 s) for the web fonts so canvases don't bake in a fallback. */
export function loadFonts() {
  if (!document.fonts?.load) return Promise.resolve();
  const faces = ['40px Audiowide', '300 40px Roboto', '400 40px Roboto', '500 40px Roboto', '400 40px "Anonymous Pro"', '700 40px "Anonymous Pro"'];
  return Promise.race([
    Promise.all(faces.map((f) => document.fonts.load(f).catch(() => null))),
    new Promise((r) => setTimeout(r, 3000)),
  ]);
}

/** Check mark inside a size×size box at (x, y = top-left). */
export function drawCheck(g, x, y, size, color, width = size * 0.16) {
  g.save();
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'square';
  g.beginPath();
  g.moveTo(x + size * 0.12, y + size * 0.55);
  g.lineTo(x + size * 0.4, y + size * 0.82);
  g.lineTo(x + size * 0.9, y + size * 0.2);
  g.stroke();
  g.restore();
}

/** Status square: filled (done) or outlined (pending). */
export function drawBox(g, x, y, size, color, filled) {
  g.save();
  if (filled) {
    g.fillStyle = color;
    g.fillRect(x, y, size, size);
  } else {
    g.strokeStyle = color;
    g.lineWidth = Math.max(2, size * 0.1);
    g.strokeRect(x + g.lineWidth / 2, y + g.lineWidth / 2, size - g.lineWidth, size - g.lineWidth);
  }
  g.restore();
}

/** Right-pointing chevron (play / action cue). */
export function drawChevron(g, x, y, size, color) {
  g.save();
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + size * 0.8, y + size / 2);
  g.lineTo(x, y + size);
  g.closePath();
  g.fill();
  g.restore();
}

/** Corner brackets around a rectangle — the HUD's frame motif. */
export function drawBrackets(g, x, y, w, h, len, color, width = 3) {
  g.save();
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    g.moveTo(cx + dx * len, cy);
    g.lineTo(cx, cy);
    g.lineTo(cx, cy + dy * len);
  }
  g.stroke();
  g.restore();
}
