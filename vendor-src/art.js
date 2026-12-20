/* ---------- drawings for each craft ---------- */
// a five-petal flower and a leaf, in the colours of the invite's watercolours
function fl(x, y, r, c1, c2, rot = 0) {
  const id = "f" + Math.round(x * 7 + y * 13 + r * 3);
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><defs><radialGradient id="${id}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient></defs>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="${-r * .5}" rx="${r * .36}" ry="${r * .55}" fill="url(#${id})" opacity=".94" transform="rotate(${a})"/>`).join("")}<circle r="${r * .2}" fill="#f2b84b"/><circle r="${r * .09}" fill="#c98a2e"/></g>`;
}
function lf(x, y, rot, len, c = "#9db38f") {
  return `<path d="M0 0 C${len * .3} ${-len * .22} ${len * .7} ${-len * .22} ${len} 0 C${len * .7} ${len * .22} ${len * .3} ${len * .22} 0 0Z" fill="${c}" opacity=".9" transform="translate(${x} ${y}) rotate(${rot})"/>`;
}
function rose(x, y, r, c1, c2) {
  // petals in rings around a tight centre
  return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${c1}"/><path d="M${-r * .92} ${r * .1} Q0 ${r * 1.15} ${r * .92} ${r * .1} Q0 ${r * .62} ${-r * .92} ${r * .1}Z" fill="${c2}" opacity=".35"/><circle r="${r * .66}" fill="${c1}" stroke="${c2}" stroke-opacity=".45" stroke-width="${r * .07}"/><path d="M${-r * .6} ${-r * .1} Q0 ${r * .7} ${r * .6} ${-r * .1}" fill="none" stroke="${c2}" stroke-opacity=".5" stroke-width="${r * .07}"/><circle cx="${r * .05}" cy="${-r * .08}" r="${r * .32}" fill="${c2}" opacity=".55"/><path d="M${-r * .14} ${-r * .14} Q${r * .08} ${-r * .3} ${r * .22} ${-r * .04}" fill="none" stroke="${c1}" stroke-width="${r * .08}" stroke-linecap="round"/></g>`;
}
const posy = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${lf(-4, 6, 200, 26)}${lf(6, 8, -30, 24, "#b5c7a5")}${fl(-10, 0, 18, "#f7c6cf", "#e48a9c", 10)}${fl(10, 4, 14, "#fde7a8", "#f2c14e", -20)}${fl(0, 14, 11, "#d9c8f0", "#9f86d6")}</g>`;

/* the call-time card gets each craft's own frame */
function callCard(v, time, place) {
  // "Setup" only when their own part of the plan is a setup, not someone else's line in a shared plan
  const own = planRows(v.plan), setup = /setup/i.test(own ? own.filter(r => r.you).map(r => r.w).join(" ") : v.call.what);
  const inner = `<span class="k">${setup ? "Setup" : v.call.at && !v.call.until ? "Please arrive by" : "Please arrive"}</span><div class="t">${time}</div>${place.addr || place.map ? `<div class="a">${esc(place.addr)}<a class="maplink" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(place.map || place.addr)}">Open in Google Maps</a></div>` : ""}`;
  if (v.craft === "film") return `<div class="slate" aria-hidden="true"></div>${inner}`;
  if (v.craft === "makeup") {
    // dressing-table bulbs around the mirror
    let b = "";
    for (let i = 0; i < 6; i++) b += `<i style="left:${12 + i * 15.2}%;top:-8px;--d:${i}"></i>`;
    for (let i = 0; i < 4; i++) b += `<i style="left:-8px;top:${18 + i * 21}%;--d:${i + 6}"></i><i style="right:-8px;top:${18 + i * 21}%;--d:${i + 6}"></i>`;
    return `<div class="bulbs" aria-hidden="true">${b}</div>${inner}`;
  }
  if (v.craft === "garden") return `<svg class="twine" viewBox="0 0 60 70" aria-hidden="true"><path d="M30 64 C10 40 48 24 22 2 M30 64 C46 44 20 28 44 4" fill="none" stroke="#b08d5f" stroke-width="1.6"/></svg><i class="hole" aria-hidden="true"></i>${inner}<svg class="tagflowers" viewBox="-40 -30 80 60" aria-hidden="true">${posy(0, 0, 1)}</svg>`;
  if (v.craft === "paint") return `<div class="rings" aria-hidden="true"></div>${inner}<span class="scribble" aria-hidden="true">see you there!</span>`;
  if (v.craft === "negative") return `<div class="sprockets top" aria-hidden="true"></div><span class="edge-no" aria-hidden="true">▸ 24A</span>${inner.replace('<span class="tm">', '<span class="tm"><svg class="grease" viewBox="0 0 200 90" preserveAspectRatio="none" aria-hidden="true"><path d="M58 9 C118 -1 178 8 191 33 C203 57 170 83 106 86 C47 89 6 72 8 46 C10 22 46 7 92 5" fill="none" stroke="#a52d43" stroke-width="3.2" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>')}<div class="sprockets bottom" aria-hidden="true"></div>`;
  return inner;
}

/* things around the names on the first page */
const MOTIF = {
  film: () => `<div class="vf"><i></i><i></i><i></i><i></i><span class="rec">REC</span><span class="tc" id="tc">00:00:00:00</span></div>`,
  makeup: () => [[14, 30], [84, 26], [24, 52], [78, 48], [50, 22], [90, 60], [8, 62]].map(([x, y], i) => `<i class="spark" style="left:${x}%;top:${y}%;--d:${i * .45}s"></i>`).join(""),
  garden: () => `<img class="spray l" src="assets/side-left.webp" alt=""><img class="spray r" src="assets/side-right.webp" alt="">`,
  paint: () => `<i class="wash w1"></i><i class="wash w2"></i><i class="wash w3"></i><i class="wash w4"></i>`,
  negative: () => `<div class="edge l"><span>JK 06.03.27 ▸ 1A ▸ 2 ▸ 2A</span></div><div class="edge r"><span>▸ 3 ▸ 3A ▸ 4 ▸ 4A</span></div>`,
};

/* the picture on the last page, in place of our photo */
const ART = {
  film: () => `<svg viewBox="0 0 220 212">
    <defs><pattern id="stp" width="26" height="22" patternUnits="userSpaceOnUse" patternTransform="skewX(-32)"><rect width="13" height="22" fill="#f6f1e8"/><rect x="13" width="13" height="22" fill="#2f3a2d"/></pattern></defs>
    <rect x="22" y="72" width="176" height="104" rx="8" fill="#2f3a2d"/>
    <rect x="22" y="72" width="176" height="18" fill="url(#stp)"/>
    <g transform="rotate(-15 24 68)"><rect x="22" y="48" width="176" height="18" rx="3" fill="url(#stp)" stroke="#2f3a2d" stroke-width="2"/></g>
    <circle cx="27" cy="69" r="4.5" fill="#b39058"/>
    <g font-family="Jost, sans-serif" fill="#f6f1e8">
      <text x="34" y="108" font-size="7.5" letter-spacing="2.4" opacity=".6">PRODUCTION</text>
      <text x="34" y="128" font-family="Cormorant Garamond, serif" font-style="italic" font-size="21">jed &amp; kah ming</text>
      <path d="M30 138 H190 M90 138 V170 M146 138 V170" stroke="#f6f1e8" stroke-opacity=".28"/>
      <text x="36" y="151" font-size="6.5" letter-spacing="2" opacity=".6">SCENE</text><text x="36" y="166" font-size="13">1</text>
      <text x="96" y="151" font-size="6.5" letter-spacing="2" opacity=".6">TAKE</text><text x="96" y="166" font-size="13">1</text>
      <text x="152" y="151" font-size="6.5" letter-spacing="2" opacity=".6">DATE</text><text x="152" y="166" font-size="11">06.03.27</text>
    </g>
    ${posy(20, 190, 1.05)}${posy(202, 188, .8)}
  </svg>`,
  makeup: v => {
    const blush = v.tone === "peach" ? ["#f6c3ad", "#e08e6d"] : ["#f4bcc4", "#d97d8c"];
    return `<svg viewBox="0 0 220 210">
    <defs><linearGradient id="mir" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfbf8"/><stop offset=".55" stop-color="#e9eef2"/><stop offset="1" stop-color="#d8e0e6"/></linearGradient>
      <radialGradient id="pan1" cx="35%" cy="35%"><stop offset="0" stop-color="${blush[0]}"/><stop offset="1" stop-color="${blush[1]}"/></radialGradient>
      <radialGradient id="pan2" cx="35%" cy="35%"><stop offset="0" stop-color="#fff6e6"/><stop offset=".6" stop-color="#f0d6ae"/><stop offset="1" stop-color="#d9b47e"/></radialGradient></defs>
    <ellipse cx="110" cy="66" rx="66" ry="48" fill="#d7bd8a"/><ellipse cx="110" cy="66" rx="58" ry="41" fill="url(#mir)"/>
    <path d="M78 46 L96 34 M86 60 L116 38" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <rect x="96" y="106" width="28" height="10" rx="3" fill="#c9ab72"/>
    <ellipse cx="110" cy="150" rx="70" ry="44" fill="#d7bd8a"/><ellipse cx="110" cy="146" rx="62" ry="37" fill="#f8efe6"/>
    <ellipse cx="88" cy="146" rx="24" ry="20" fill="url(#pan1)"/><ellipse cx="134" cy="146" rx="22" ry="19" fill="url(#pan2)"/>
    <path d="M124 138 l3 -6 l3 6 l6 3 l-6 3 l-3 6 l-3 -6 l-6 -3 z" fill="#fff" opacity=".85"/>
    <g transform="rotate(-36 168 160)"><rect x="128" y="157" width="62" height="7" rx="3.5" fill="#3e3335"/><rect x="188" y="155.5" width="12" height="10" rx="2" fill="#c9ab72"/><path d="M199 154 C214 152 226 157 228 160.5 C226 164 214 169 199 167 Z" fill="${blush[0]}"/></g>
    ${posy(26, 186, 1.2)}
  </svg>`;
  },
  garden: () => `<svg viewBox="0 0 220 230">
    <path d="M110 214 L84 122 M110 214 L104 118 M110 214 L122 118 M110 214 L142 124" stroke="#7f9a72" stroke-width="2.4"/>
    <path d="M66 120 L154 120 L120 212 L100 212 Z" fill="#e8d6b8"/><path d="M66 120 L100 212 M154 120 L120 212" stroke="#cdb68e" stroke-width="1"/><path d="M84 120 L106 212" stroke="#d9c39d" stroke-width=".8"/>
    ${lf(60, 98, 200, 40)}${lf(158, 96, -20, 40)}${lf(70, 70, 230, 34, "#b5c7a5")}${lf(150, 66, -50, 34, "#b5c7a5")}${lf(110, 40, -90, 30)}
    ${rose(86, 88, 22, "#f0b49a", "#d7876a")}${rose(134, 92, 20, "#8b3d4a", "#6a2633")}${rose(110, 66, 21, "#f6d7cd", "#e0a99a")}
    ${fl(108, 106, 26, "#fff6ef", "#f0d6c8", 12)}${fl(70, 62, 18, "#f7c6cf", "#e48a9c", 30)}${fl(150, 60, 17, "#fde7a8", "#f2c14e", -15)}
    ${rose(64, 110, 12, "#8b3d4a", "#6a2633")}${fl(156, 116, 14, "#f6d0bf", "#e59a7f")}${fl(124, 44, 12, "#d9c8f0", "#9f86d6")}${fl(92, 42, 11, "#f7c6cf", "#e48a9c")}
    <path d="M110 168 C92 156 84 170 98 176 C104 178 108 172 110 168 C112 172 116 178 122 176 C136 170 128 156 110 168 Z" fill="#c98b8b"/><path d="M106 170 L96 196 M114 170 L126 194" stroke="#c98b8b" stroke-width="4" stroke-linecap="round"/><circle cx="110" cy="169" r="4" fill="#b06f7a"/>
  </svg>`,
  paint: () => `<svg viewBox="0 0 220 190">
    <defs><filter id="wc" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></defs>
    <g filter="url(#wc)"><path fill-rule="evenodd" d="M106 30 C160 28 196 56 194 88 C192 116 162 110 152 122 C142 136 156 152 128 160 C80 172 28 148 24 104 C20 60 58 32 106 30 Z M70 118 a11 10 0 1 0 .1 0 Z" fill="#efe3cf" stroke="#c9ab72" stroke-width="1.5"/>
      <circle cx="68" cy="70" r="13" fill="#8fb69b"/><circle cx="104" cy="56" r="12" fill="#efbcbf"/><circle cx="140" cy="62" r="12" fill="#f2d48a"/><circle cx="168" cy="86" r="11" fill="#b8d0e6"/><circle cx="58" cy="100" r="9" fill="#d2c1e3"/><circle cx="114" cy="128" r="12" fill="#2f5a43"/></g>
    <g transform="rotate(32 150 130)"><rect x="96" y="127" width="92" height="6" rx="3" fill="#7a5b3a"/><rect x="88" y="125.5" width="12" height="9" rx="1.5" fill="#c9ab72"/><path d="M89 125 C76 126 66 129 60 130 C66 131 76 134 89 135 Z" fill="#2f5a43"/></g>
    ${posy(190, 170, 1)}
  </svg>`,
  negative: () => `<svg viewBox="0 0 230 210">
    <path d="M140 112 L206 120 C214 121 218 128 214 134 L206 146 L140 150 Z" fill="#6b3f26"/>
    ${[0, 1, 2, 3].map(i => `<rect x="${150 + i * 14}" y="${118 + i * 1}" width="6" height="5" rx="1" fill="#faf6ef"/><rect x="${150 + i * 14}" y="${140 + i * .5}" width="6" height="5" rx="1" fill="#faf6ef"/>`).join("")}
    <rect x="94" y="22" width="32" height="18" rx="3" fill="#8f8a84"/>
    <rect x="56" y="36" width="108" height="18" rx="5" fill="#a7a19a"/>
    <rect x="60" y="50" width="100" height="120" rx="6" fill="#2e2a2a"/>
    <rect x="56" y="164" width="108" height="16" rx="5" fill="#a7a19a"/>
    <rect x="60" y="74" width="100" height="72" fill="#f1e9dc"/>
    <rect x="60" y="74" width="100" height="14" fill="#7d2a3a"/>
    <text x="110" y="84.5" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="8" fill="#faf6ef" letter-spacing="1.5">36 EXP</text>
    <text x="110" y="113" text-anchor="middle" font-family="Cormorant Garamond, serif" font-style="italic" font-size="17" fill="#2e2a2a">jed &amp; kah ming</text>
    <text x="110" y="133" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="8.5" fill="#6b5f57" letter-spacing="2">06.03.2027</text>
    ${posy(42, 186, 1.2)}${posy(190, 192, .9)}
  </svg>`,
};
