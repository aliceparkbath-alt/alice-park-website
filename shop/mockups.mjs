// Illustrated product mockups (SVG). Pure function: mockup(product, colourKey, designKey) -> SVG string.
import { COLOURS, DESIGNS } from "./catalogue.mjs";

const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v + amt)));
  return "#" + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("");
};

function art(designKey, dark, cx, cy, w) {
  const d = DESIGNS[designKey];
  const h = w / d.ratio;
  return `<image href="${dark ? d.dark : d.light}" x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
}

const stroke = (hex) => shade(hex, COLOURS_DARK(hex) ? 28 : -30);
const COLOURS_DARK = (hex) => parseInt(hex.slice(1, 3), 16) < 110;

function tee(fill, o) {
  const s = stroke(fill), k = o.kids ? 0.82 : 1, wide = o.wide ? 14 : 0;
  return `<g transform="translate(${200 - 200 * k} ${o.kids ? 40 : 10}) scale(${k})">
  <path d="M${130 - wide} 60 L${70 - wide} 92 L${40 - wide} 160 L${88 - wide} 182 L${108 - wide} 140 L${108 - wide} 380 Q200 392 ${292 + wide} 380 L${292 + wide} 140 L${312 + wide} 182 L${360 + wide} 160 L${330 + wide} 92 L${270 + wide} 60 Q258 92 200 92 Q142 92 ${130 - wide} 60 Z" fill="${fill}" stroke="${s}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M142 64 Q200 104 258 64" fill="none" stroke="${s}" stroke-width="4"/>
  <path d="M${108 - wide} 140 L${108 - wide} 380" stroke="${s}" stroke-width="1.5" opacity=".5"/><path d="M${292 + wide} 140 L${292 + wide} 380" stroke="${s}" stroke-width="1.5" opacity=".5"/>
  </g>`;
}
function hoodie(fill, o) {
  const s = stroke(fill);
  return `<g transform="translate(0 6)">
  <path d="M138 70 L84 98 L50 300 L92 310 L112 170 L112 386 Q200 398 288 386 L288 170 L308 310 L350 300 L316 98 L262 70 Z" fill="${fill}" stroke="${s}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M138 70 Q130 18 200 14 Q270 18 262 70 Q236 110 200 112 Q164 110 138 70 Z" fill="${shade(fill, COLOURS_DARK(fill) ? 14 : -14)}" stroke="${s}" stroke-width="2.5"/>
  <path d="M160 74 Q200 120 240 74" fill="none" stroke="${s}" stroke-width="3"/>
  <line x1="186" y1="104" x2="182" y2="150" stroke="${s}" stroke-width="2.5"/><line x1="214" y1="104" x2="218" y2="150" stroke="${s}" stroke-width="2.5"/>
  ${o.noPouch ? "" : `<path d="M140 300 L260 300 L278 370 L122 370 Z" fill="none" stroke="${s}" stroke-width="2"/>`}
  <rect x="50" y="296" width="42" height="14" rx="5" fill="${shade(fill, -10)}" stroke="${s}" stroke-width="1.5" transform="rotate(4 71 303)"/>
  <rect x="308" y="296" width="42" height="14" rx="5" fill="${shade(fill, -10)}" stroke="${s}" stroke-width="1.5" transform="rotate(-4 329 303)"/>
  <rect x="112" y="374" width="176" height="16" rx="4" fill="${shade(fill, -10)}" stroke="${s}" stroke-width="1.5"/>
  </g>`;
}
function sweat(fill) {
  const s = stroke(fill);
  return `<g transform="translate(0 12)">
  <path d="M136 56 L74 86 L44 300 L88 310 L110 168 L110 382 Q200 394 290 382 L290 168 L312 310 L356 300 L326 86 L264 56 Q252 86 200 86 Q148 86 136 56 Z" fill="${fill}" stroke="${s}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M140 58 Q200 102 260 58" fill="none" stroke="${s}" stroke-width="6"/>
  <rect x="44" y="296" width="44" height="16" rx="5" fill="${shade(fill, -10)}" stroke="${s}" stroke-width="1.5" transform="rotate(4 66 304)"/>
  <rect x="312" y="296" width="44" height="16" rx="5" fill="${shade(fill, -10)}" stroke="${s}" stroke-width="1.5" transform="rotate(-4 334 304)"/>
  <rect x="110" y="368" width="180" height="18" rx="4" fill="${shade(fill, -10)}" stroke="${s}" stroke-width="1.5"/>
  </g>`;
}
function gilet(fill) {
  const s = shade(fill, 40), id = "sh" + Math.random().toString(36).slice(2, 7);
  return `<defs><pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2.2" fill="${shade(fill, 22)}"/><circle cx="8" cy="8" r="2" fill="${shade(fill, 14)}"/></pattern></defs>
  <g transform="translate(0 10)">
  <path d="M142 54 L112 70 Q118 118 104 160 L104 382 Q200 394 296 382 L296 160 Q282 118 288 70 L258 54 Q244 96 200 98 Q156 96 142 54 Z" fill="${fill}" stroke="${s}" stroke-width="2.5"/>
  <path d="M142 54 L112 70 Q118 118 104 160 L104 382 Q200 394 296 382 L296 160 Q282 118 288 70 L258 54 Q244 96 200 98 Q156 96 142 54 Z" fill="url(#${id})" opacity=".55"/>
  <path d="M142 54 Q200 30 258 54 L250 74 Q200 58 150 74 Z" fill="${shade(fill, 18)}" stroke="${s}" stroke-width="2"/>
  <line x1="200" y1="98" x2="200" y2="388" stroke="${shade(fill, 60)}" stroke-width="3"/>
  <rect x="196" y="100" width="8" height="16" rx="2" fill="#c8612b"/>
  <path d="M120 250 L180 250" stroke="${s}" stroke-width="2"/><path d="M220 250 L280 250" stroke="${s}" stroke-width="2"/>
  </g>`;
}
function cap(fill) {
  const s = stroke(fill);
  return `<g transform="translate(0 40)">
  <path d="M84 240 Q84 96 200 92 Q316 96 316 240 Z" fill="${fill}" stroke="${s}" stroke-width="2.5"/>
  <path d="M200 92 L200 240" stroke="${s}" stroke-width="1.5" opacity=".5"/><path d="M200 92 Q140 120 128 240" fill="none" stroke="${s}" stroke-width="1.2" opacity=".4"/><path d="M200 92 Q260 120 272 240" fill="none" stroke="${s}" stroke-width="1.2" opacity=".4"/>
  <circle cx="200" cy="94" r="7" fill="${shade(fill, -12)}" stroke="${s}" stroke-width="1.5"/>
  <path d="M70 236 Q200 214 330 236 Q350 262 320 278 Q200 252 80 278 Q50 262 70 236 Z" fill="${shade(fill, COLOURS_DARK(fill) ? 10 : -10)}" stroke="${s}" stroke-width="2.5"/>
  </g>`;
}
function beanie(fill) {
  const s = stroke(fill), id = "rb" + Math.random().toString(36).slice(2, 7);
  return `<defs><pattern id="${id}" width="9" height="20" patternUnits="userSpaceOnUse"><rect width="4" height="20" fill="${shade(fill, -14)}"/></pattern></defs>
  <g transform="translate(0 20)">
  <path d="M100 250 Q96 70 200 64 Q304 70 300 250 Z" fill="${fill}" stroke="${s}" stroke-width="2.5"/>
  <path d="M100 250 Q96 70 200 64 Q304 70 300 250 Z" fill="url(#${id})" opacity=".35"/>
  <rect x="88" y="236" width="224" height="96" rx="14" fill="${shade(fill, COLOURS_DARK(fill) ? 8 : -6)}" stroke="${s}" stroke-width="2.5"/>
  <rect x="88" y="236" width="224" height="96" rx="14" fill="url(#${id})" opacity=".3"/>
  </g>`;
}
function mug(fill, o) {
  return `<g transform="translate(0 20)">
  <path d="M276 150 Q340 150 340 214 Q340 278 270 282" fill="none" stroke="#d9d6cf" stroke-width="22"/>
  <path d="M96 100 L96 320 Q96 346 128 346 L252 346 Q284 346 284 320 L284 100 Z" fill="${fill}" stroke="#d6d3cc" stroke-width="2.5"/>
  <ellipse cx="190" cy="100" rx="94" ry="20" fill="${o.inside || "#e9e6df"}" stroke="#d6d3cc" stroke-width="2.5"/>
  <ellipse cx="190" cy="104" rx="80" ry="13" fill="${o.inside ? shade(o.inside, -25) : "#d8d4cc"}"/>
  <path d="M110 120 L110 320" stroke="#fff" stroke-width="10" opacity=".55" stroke-linecap="round"/>
  </g>`;
}
function enamel() {
  return `<g transform="translate(0 40)">
  <path d="M272 140 Q330 140 330 196 Q330 252 270 256" fill="none" stroke="#1c1c1c" stroke-width="14"/>
  <path d="M104 100 L112 300 Q114 320 140 320 L244 320 Q270 320 272 300 L280 100 Z" fill="#f6f5f1" stroke="#d6d3cc" stroke-width="2.5"/>
  <ellipse cx="192" cy="100" rx="88" ry="16" fill="#efede8" stroke="#1c1c1c" stroke-width="6"/>
  <path d="M112 300 Q114 320 140 320 L244 320 Q270 320 272 300" fill="none" stroke="#1c1c1c" stroke-width="6"/>
  </g>`;
}
function travel() {
  return `<g transform="translate(0 6)">
  <path d="M262 130 Q320 130 320 200 Q320 262 262 266" fill="none" stroke="#cfccc5" stroke-width="18"/>
  <path d="M124 92 L132 372 Q134 392 158 392 L222 392 Q246 392 248 372 L256 92 Z" fill="#f5f4f0" stroke="#d6d3cc" stroke-width="2.5"/>
  <rect x="116" y="60" width="148" height="38" rx="10" fill="#2b2b2b"/><rect x="170" y="50" width="40" height="14" rx="5" fill="#2b2b2b"/>
  <path d="M138 110 L144 370" stroke="#fff" stroke-width="9" opacity=".6" stroke-linecap="round"/>
  </g>`;
}
function tote(fill) {
  const s = stroke(fill);
  return `<g transform="translate(0 10)">
  <path d="M150 140 Q150 40 200 40 Q250 40 250 140" fill="none" stroke="${shade(fill, 20)}" stroke-width="12"/>
  <path d="M96 130 L304 130 L314 392 L86 392 Z" fill="${fill}" stroke="${s}" stroke-width="2.5"/>
  <path d="M96 130 L304 130" stroke="${s}" stroke-width="5"/>
  </g>`;
}

function canvasShape(fill) {
  return `<g transform="translate(0 6)">
  <rect x="94" y="40" width="212" height="300" fill="${fill}" stroke="${shade(fill, COLOURS_DARK(fill) ? 30 : -28)}" stroke-width="2"/>
  <path d="M306 40 L318 50 L318 350 L306 340 Z" fill="${shade(fill, COLOURS_DARK(fill) ? 18 : -22)}"/>
  <path d="M94 340 L306 340 L318 350 L106 350 Z" fill="${shade(fill, COLOURS_DARK(fill) ? 10 : -30)}"/>
  </g>`;
}
const LAYOUT = {
  canvas: () => ({ cx: 200, cy: 196, w: 150 }),
  tee: (o) => ({ cx: 200, cy: o.kids ? 205 : 190, w: o.kids ? 98 : 120 }),
  hoodie: () => ({ cx: 200, cy: 222, w: 112 }),
  sweat: () => ({ cx: 200, cy: 196, w: 120 }),
  gilet: () => ({ cx: 250, cy: 168, w: 58 }),
  cap: () => ({ cx: 200, cy: 210, w: 82 }),
  beanie: () => ({ cx: 200, cy: 304, w: 74 }),
  mug: () => ({ cx: 190, cy: 236, w: 124 }),
  enamel: () => ({ cx: 192, cy: 250, w: 118 }),
  travel: () => ({ cx: 190, cy: 250, w: 92 }),
  tote: () => ({ cx: 200, cy: 270, w: 150 }),
};
const SHAPES = { canvas: canvasShape, tee, hoodie, sweat, gilet, cap, beanie, mug, enamel, travel, tote };

export function mockup(p, colourKey, designKey, bg = "#f1ebe1") {
  const c = COLOURS[colourKey] || COLOURS.white;
  const body = SHAPES[p.shape](c.hex, p);
  const L = LAYOUT[p.shape](p);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 420" role="img" aria-label="${p.name} in ${c.label} with ${DESIGNS[designKey].label} design">
  <rect width="400" height="420" fill="${bg}"/><ellipse cx="200" cy="404" rx="130" ry="9" fill="#000" opacity=".07"/>
  ${body}${art(designKey, c.dark, L.cx, L.cy, L.w)}</svg>`;
}
