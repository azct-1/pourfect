/**
 * glass.js: draws a finished drink as an SVG picture: glass, layered liquid,
 * ice, straw, rim salt or sugar, and fruit garnishes. Used on the study cards.
 */
/* ---------- glass art ---------- */
const FRUIT = {
  lime: ["#4c9a1e", "#b9e36e"],
  lemon: ["#dcae10", "#fbe774"],
  orange: ["#e2700c", "#ffb04a"],
};
function wheel(x, y, k) {
  const [r, f] = FRUIT[k];
  let s = `<g transform="translate(${x} ${y})"><circle r="12" fill="${r}"/><circle r="9.5" fill="${f}"/>`;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    s += `<line x1="0" y1="0" x2="${(9 * Math.cos(a)).toFixed(1)}" y2="${(9 * Math.sin(a)).toFixed(1)}" stroke="${r}" stroke-opacity=".5" stroke-width="1"/>`;
  }
  return s + "</g>";
}
function wedge(x, y, k) {
  const [r, f] = FRUIT[k];
  return `<g transform="translate(${x} ${y}) rotate(-25)"><path d="M-12 0 A12 12 0 0 0 12 0 Z" fill="${r}"/><path d="M-9.5 0 A9.5 9.5 0 0 0 9.5 0 Z" fill="${f}"/></g>`;
}
function garnish(c, g) {
  const [l, r, y] = g.rim;
  let s = "";
  for (const k of c.gar) {
    if (k === "limeWheel") s += wheel(r - 2, y, "lime");
    if (k === "lemonWheel") s += wheel(r - 2, y, "lemon");
    if (k === "orangeWheel") s += wheel(r - 2, y, "orange");
    if (k === "limeWedge") s += wedge(r - 2, y, "lime");
    if (k === "lemonWedge") s += wedge(r - 2, y, "lemon");
    if (k === "cherry") {
      const cx = r - 20,
        cy = y - 5;
      s += `<path d="M${cx} ${cy} C${cx + 2} ${cy - 10} ${cx + 8} ${cy - 14} ${cx + 13} ${cy - 18}" stroke="#4f7a24" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="#c8102e"/><circle cx="${cx - 2}" cy="${cy - 2}" r="1.7" fill="#fff" opacity=".65"/>`;
    }
    if (k === "lemonTwist" || k === "orangeTwist") {
      const col = k === "lemonTwist" ? "#e9bd16" : "#ea7a12";
      s += `<path transform="translate(${r} ${y - 2})" d="M0 0 c7 3 4 10 -2 12 c-7 2 -5 9 1 11 c6 2 4 8 -1 9" stroke="${col}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
    }
    if (k === "orangePeel")
      s += `<ellipse cx="${r - 6}" cy="${y - 3}" rx="11" ry="4.5" transform="rotate(-28 ${r - 6} ${y - 3})" fill="#ff9a2e" stroke="#d9690b" stroke-width="1.5"/>`;
    if (k === "mint") {
      const mx = r - 14,
        my = y - 9;
      [-35, 0, 35].forEach((a) => {
        s += `<ellipse cx="${mx}" cy="${my}" rx="4.2" ry="9" transform="rotate(${a} ${mx} ${my + 8})" fill="#3c9c38" stroke="#2a7a28" stroke-width="1"/>`;
      });
    }
    if (k === "pineapple")
      s += `<g transform="translate(${r} ${y - 2})"><path d="M-3 -9 L-8 -22 M0 -10 L0 -25 M3 -9 L8 -22" stroke="#3a9a2a" stroke-width="3" stroke-linecap="round"/><path d="M-13 6 L13 6 L0 -10 Z" fill="#f6c93a" stroke="#cf960f" stroke-width="1.5"/></g>`;
    if (k === "strawberry")
      s += `<g transform="translate(${r - 4} ${y - 4})"><path d="M0 11 C-11 2 -10 -6 -4 -7 C-1 -8 0 -6 0 -6 C0 -6 1 -8 4 -7 C10 -6 11 2 0 11 Z" fill="#e0234a"/><circle cx="-3" cy="0" r=".9" fill="#ffe08a"/><circle cx="3" cy="2" r=".9" fill="#ffe08a"/><circle cx="0" cy="5" r=".9" fill="#ffe08a"/><path d="M-5 -7 L0 -11 L5 -7 L0 -5 Z" fill="#3a9a2a"/></g>`;
    if (k === "peachSlice")
      s += `<path transform="translate(${r - 2} ${y})" d="M-12 0 A12 12 0 0 0 12 0 A12 6 0 0 1 -12 0 Z" fill="#f7a676" stroke="#df7533" stroke-width="1.5"/>`;
    if (k === "appleSlice")
      s += `<path transform="translate(${r - 2} ${y})" d="M-12 0 A12 12 0 0 0 12 0 A12 6 0 0 1 -12 0 Z" fill="#f6f2d6" stroke="#5f9e23" stroke-width="2.6"/>`;
    if (k === "celery") {
      const cx = r - 18,
        cy = y + 40;
      s += `<path d="M${cx} ${cy} L${cx + 8} ${cy - 36}" stroke="#86c552" stroke-width="6" stroke-linecap="round"/><path d="M${cx + 8} ${cy - 36} l-7 -8 M${cx + 8} ${cy - 36} l1 -11 M${cx + 8} ${cy - 36} l8 -7" stroke="#4f9a2a" stroke-width="3" stroke-linecap="round"/>`;
    }
    if (k === "onions") {
      const x1 = r + 2,
        y1 = y - 16,
        x2 = g.cx + 4,
        y2 = g.top + 30;
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c99a5a" stroke-width="2" stroke-linecap="round"/>`;
      [0.5, 0.68, 0.86].forEach((t) => {
        const ox = x1 + (x2 - x1) * t,
          oy = y1 + (y2 - y1) * t;
        s += `<circle cx="${ox}" cy="${oy}" r="4.6" fill="#f4f0e2" stroke="#c9bfa6" stroke-width="1"/>`;
      });
    }
    if (k === "nutmeg")
      [-9, -4, 1, 5, 9, -1].forEach((dx, i) => {
        s += `<circle cx="${g.cx + dx}" cy="${g.top + (i % 2 ? 2 : 0.5)}" r="1.4" fill="#7a4a1e"/>`;
      });
    if (k === "chocolate")
      s += `<path d="M${l + 9} ${g.top + 8} L${r - 9} ${g.top + 15} L${l + 11} ${g.top + 24} L${r - 11} ${g.top + 33}" stroke="#3a1d10" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".9"/>`;
    if (k === "coffeeBeans") {
      [
        [g.cx - 9, g.top + 1],
        [g.cx, g.top - 0.5],
        [g.cx + 9, g.top + 1],
      ].forEach(([bx, by]) => {
        s += `<ellipse cx="${bx}" cy="${by}" rx="3.8" ry="2.7" fill="#3b2314"/><line x1="${bx - 2.5}" y1="${by}" x2="${bx + 2.5}" y2="${by}" stroke="#7a5236" stroke-width=".8"/>`;
      });
    }
    if (k === "olives") {
      const x1 = r + 2,
        y1 = y - 16,
        x2 = g.cx + 4,
        y2 = g.top + 30;
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c99a5a" stroke-width="2" stroke-linecap="round"/>`;
      [0.5, 0.68, 0.86].forEach((t) => {
        const ox = x1 + (x2 - x1) * t,
          oy = y1 + (y2 - y1) * t;
        s += `<ellipse cx="${ox}" cy="${oy}" rx="5" ry="6.4" fill="#7c9a2c" stroke="#5a7518" stroke-width="1"/><circle cx="${ox}" cy="${oy - 3}" r="2" fill="#d23a2a"/>`;
      });
    }
  }
  return s;
}
function rimDots(c, g) {
  const [l, r, y] = g.rim;
  const k = c.gar.find((x) => x === "saltRim" || x === "sugarRim");
  if (!k) return "";
  return `<line x1="${l + 1}" y1="${y}" x2="${r - 1}" y2="${y}" stroke="var(--rim-edge)" stroke-width="5" stroke-linecap="round" opacity=".55"/><line x1="${l + 1}" y1="${y}" x2="${r - 1}" y2="${y}" stroke="var(--rim)" stroke-width="4" stroke-dasharray="1.6 2.4" stroke-linecap="round"/>`;
}
function grad(id, cols, layer) {
  let s = `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0">`;
  const n = cols.length;
  if (layer) {
    cols.forEach((c, i) => {
      s += `<stop offset="${((i / n) * 100).toFixed(1)}%" stop-color="${c}"/><stop offset="${(((i + 1) / n) * 100 - 0.5).toFixed(1)}%" stop-color="${c}"/>`;
    });
  } else
    cols.forEach((c, i) => {
      s += `<stop offset="${n === 1 ? 0 : ((i / (n - 1)) * 100).toFixed(1)}%" stop-color="${c}"/>`;
    });
  return s + "</linearGradient>";
}
function ice(g, big, count) {
  const t = g.top,
    cx = g.cx;
  let pts = big
    ? [[cx - 13, t + 12, 6, 26]]
    : [
        [cx - 16, t + 3, -8, 14],
        [cx + 2, t + 1, 10, 14],
        [cx - 6, t + 19, 4, 14],
        [cx + 12, t + 21, -12, 14],
        [cx - 14, t + 38, 12, 14],
        [cx + 6, t + 44, -6, 14],
      ].slice(0, count);
  return pts
    .map(
      ([x, y, a, w]) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="3" transform="rotate(${a} ${x + w / 2} ${y + w / 2})" fill="#fff" fill-opacity=".38" stroke="#fff" stroke-opacity=".75" stroke-width="1"/>`,
    )
    .join("");
}
function glassSVG(c, uid) {
  const g = GL[c.glass];
  const tall = ["highball", "hurricane", "mason", "wine"].includes(c.glass);
  let d = `<defs>${grad("lg" + uid, c.liq, c.layer)}<clipPath id="cp${uid}"><path d="${g.bowl}"/></clipPath>`;
  if (g.mug)
    d += `<linearGradient id="cu${uid}" x1="0" x2="1"><stop offset="0" stop-color="#9a4a1c"/><stop offset=".35" stop-color="#e08a4a"/><stop offset=".55" stop-color="#f6b07a"/><stop offset="1" stop-color="#a5521f"/></linearGradient>`;
  d += "</defs>";
  let s = `<svg viewBox="0 0 120 160" role="img" aria-label="${c.name} in a ${g.label.toLowerCase()}">${d}`;
  if (g.mug) {
    s += `<path d="M90 72 C114 72 114 122 89 122" fill="none" stroke="url(#cu${uid})" stroke-width="8" stroke-linecap="round"/>`;
    s += ice({ top: 44, cx: 60 }, 0, 3);
    s += `<ellipse cx="60" cy="56" rx="31" ry="5" fill="url(#lg${uid})"/>`;
    s += `<path d="${g.bowl}" fill="url(#cu${uid})"/><path d="M28 54 L92 54" stroke="#7a3812" stroke-width="2"/><path d="M36 64 L37 138" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>`;
    s += garnish(c, g);
    return s + "</svg>";
  }
  if (c.straw)
    s += `<line x1="${g.rim[1] - 10}" y1="${g.rim[2] - 18}" x2="${g.cx - 2}" y2="${g.top + 60}" stroke="var(--straw)" stroke-width="4" stroke-linecap="round"/>`;
  s += `<path d="${g.bowl}" fill="var(--glass-fill)"/>`;
  s += `<g clip-path="url(#cp${uid})"><rect x="0" y="${g.top}" width="120" height="${160 - g.top}" fill="url(#lg${uid})"/>`;
  if (c.ice) s += ice(g, c.big, tall ? 6 : c.glass === "margarita" ? 3 : 4);
  s += `<rect x="0" y="${g.top}" width="120" height="1.6" fill="#fff" opacity=".45"/>`;
  if (g.base)
    s += `<rect x="0" y="${g.base}" width="120" height="${146 - g.base}" fill="var(--glass-base)"/>`;
  s += `<path d="M${g.rim[0] + 7} ${g.rim[2] + 8} L${g.rim[0] + 9} ${g.rim[2] + 40}" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/></g>`;
  s += `<path d="${g.bowl}" fill="none" stroke="var(--glass-stroke)" stroke-width="2.2" stroke-linejoin="round"/>`;
  if (g.jar) {
    s += `<path d="M33 40 L87 40 M33 45 L87 45" stroke="var(--glass-stroke)" stroke-width="1.4" opacity=".7"/>`;
  }
  if (g.stem) {
    s += `<line x1="60" y1="${g.stem[0]}" x2="60" y2="${g.stem[1]}" stroke="var(--glass-stroke)" stroke-width="2.6"/><ellipse cx="60" cy="${g.stem[1] + 2}" rx="22" ry="4" fill="var(--glass-fill)" stroke="var(--glass-stroke)" stroke-width="2"/>`;
  }
  if (g.bomb) {
    const sl = c.shotLiq;
    s += `<defs>${grad("sg" + uid, sl)}<clipPath id="sc${uid}"><path d="M46 14 L74 14 L72 54 L48 54 Z"/></clipPath></defs><g clip-path="url(#sc${uid})"><rect x="0" y="20" width="120" height="40" fill="url(#sg${uid})"/></g><path d="M46 14 L74 14 L72 54 L48 54 Z" fill="none" stroke="var(--glass-stroke)" stroke-width="2"/><path d="M60 58 L60 68 M55 63 L60 69 L65 63" stroke="var(--ink-soft)" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  s += rimDots(c, g) + garnish(c, g);
  return s + "</svg>";
}
