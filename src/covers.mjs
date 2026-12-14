// Code-drawn covers for each case file. No bitmap assets or stock illustrations.
// Every cover has its own diagram language so the project grid does not read as
// a row of identical cards with swapped colours.

const shade = (hex, amount) => {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift) => Math.max(0, Math.min(255, ((n >> shift) & 255) + amount));
  return "#" + [16, 8, 0].map((s) => channel(s).toString(16).padStart(2, "0")).join("");
};

function wavePath(x0, x1, y, amp, phase, steps = 64) {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const packet = Math.sin(Math.PI * t);
    const v =
      Math.sin(t * 31 + phase) * 0.55 +
      Math.sin(t * 12.3 + phase * 0.7) * 0.32 +
      Math.sin(t * 61 + phase * 1.3) * 0.13;
    const yy = y + v * amp * (0.35 + 0.65 * packet);
    d += (i ? "L" : "M") + x.toFixed(1) + " " + yy.toFixed(1);
  }
  return d;
}

function frame(p, kind, inner) {
  const dark = shade(p.color, -34);
  const deeper = shade(p.color, -58);
  return `<svg class="cover-art" viewBox="0 0 560 400" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="bg-${kind}" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="${p.color}"/><stop offset="0.62" stop-color="${p.color}"/><stop offset="1" stop-color="${dark}"/>
    </linearGradient>
    <pattern id="dots-${kind}" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="1.5" cy="1.5" r="1" fill="#fff7e6" opacity="0.15"/>
    </pattern>
  </defs>
  <rect width="560" height="400" fill="url(#bg-${kind})"/>
  <rect width="560" height="400" fill="url(#dots-${kind})"/>
  <circle cx="496" cy="28" r="126" fill="${deeper}" opacity="0.36"/>
  <path d="M26 26h22M26 26v22M534 26h-22M534 26v22M26 374h22M26 374v-22M534 374h-22M534 374v-22" fill="none" stroke="#fff3de" stroke-width="1.3" opacity="0.5"/>
  <text x="44" y="53" fill="#fff3de" opacity="0.78" font-family="'JetBrains Mono', monospace" font-size="11" letter-spacing="1.8">CASE ${p.no} / ${p.category[1].toUpperCase()}</text>
  <text x="522" y="92" fill="#fff3de" opacity="0.14" text-anchor="end" font-family="Newsreader, serif" font-size="94" font-weight="500">${p.no}</text>
  ${inner}
</svg>`;
}

const art = {
  wave() {
    const heights = [18, 30, 46, 68, 52, 88, 112, 76, 58, 94, 68, 42, 0, 46, 64, 82, 56, 36, 72, 104, 66, 0, 54, 86, 62, 34, 74, 98, 58, 40, 28, 18];
    const bars = heights
      .map((h, i) => {
        const x = 58 + i * 14.2;
        if (!h) {
          const label = i === 12 ? "03" : "05";
          return `<g><rect x="${x - 1}" y="144" width="9" height="122" rx="3" fill="#fff3de" fill-opacity="0.05" stroke="#ffd0a6" stroke-width="1.2" stroke-dasharray="3 5"/><text x="${x + 3.5}" y="318" fill="#fff3de" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10" opacity="0.8">${label}</text></g>`;
        }
        const highlighted = [10, 11, 14, 15].includes(i);
        return `<rect x="${x - 1}" y="${205 - h / 2}" width="8" height="${h}" rx="4" fill="${highlighted ? "#ffe0bb" : "#fff3de"}" opacity="${highlighted ? 0.95 : 0.74}"/>`;
      })
      .join("");
    return frame(
      art.p || {},
      "wave",
      `<g>
        <path d="M44 144h472M44 266h472" stroke="#fff3de" stroke-width="1" opacity="0.22" stroke-dasharray="2 6"/>
        <text x="44" y="135" fill="#fff3de" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.4" opacity="0.72">WAV / LOCAL</text>
        <text x="516" y="135" fill="#fff3de" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.4" opacity="0.72">16 kHz / LIVE</text>
        ${bars}
        <path d="M44 300h472" stroke="#fff3de" stroke-width="1" opacity="0.35"/>
        <circle cx="58" cy="300" r="3" fill="#ffe0bb"/><circle cx="504" cy="300" r="3" fill="#ffe0bb"/>
        <path d="M198 234c10 24 28 36 62 38M366 234c-10 24-28 36-62 38" fill="none" stroke="#ffe0bb" stroke-width="1.1" opacity="0.65"/>
        <text x="44" y="344" fill="#fff3de" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.5" opacity="0.68">01 02 03 04 05 06</text>
        <text x="516" y="344" fill="#fff3de" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.5" opacity="0.68">40 ms / FRAME</text>
      </g>`,
    );
  },
  tree() {
    const leaf = (x, y, w, accent = false) => `<g>
      <rect x="${x}" y="${y}" width="${w}" height="28" rx="6" fill="#fff3de" fill-opacity="${accent ? 0.18 : 0.08}" stroke="#fff3de" stroke-opacity="0.5"/>
      <circle cx="${x + 14}" cy="${y + 14}" r="3.2" fill="${accent ? "#ffe0bb" : "#fff3de"}" opacity="0.9"/>
      <rect x="${x + 25}" y="${y + 9}" width="${w * 0.38}" height="3" rx="1.5" fill="#fff3de" opacity="0.7"/>
      <rect x="${x + 25}" y="${y + 17}" width="${w * 0.22}" height="2.5" rx="1.2" fill="#fff3de" opacity="0.4"/>
    </g>`;
    return frame(
      art.p || {},
      "tree",
      `<g fill="none" stroke="#fff3de" stroke-linecap="round">
        <circle cx="112" cy="205" r="74" stroke-opacity="0.14"/><circle cx="112" cy="205" r="116" stroke-opacity="0.1" stroke-dasharray="2 8"/>
        <path d="M112 205h74c0-38-8-70 16-52M186 205c0 42 2 72 45 75" stroke-width="1.4" opacity="0.5"/>
        <path d="M186 205h48M234 205h30M234 153h84M234 280h84M318 153h28M318 280h28" stroke-width="1.6" opacity="0.75"/>
        <path d="M262 153c22-12 42-14 62-26M262 153c26 2 54 8 80 8M318 280c24 8 44 6 64 14M318 280c28-4 52-8 76-16" stroke-width="1.3" opacity="0.55"/>
        <circle cx="112" cy="205" r="11" fill="#ffe0bb" stroke="none"/>
        <circle cx="186" cy="205" r="5" fill="#fff3de" stroke="none"/>
        <circle cx="234" cy="153" r="5" fill="#fff3de" stroke="none"/>
        <circle cx="234" cy="280" r="5" fill="#fff3de" stroke="none"/>
        <circle cx="318" cy="153" r="4" fill="#ffe0bb" stroke="none"/>
        <circle cx="318" cy="280" r="4" fill="#ffe0bb" stroke="none"/>
      </g>
      ${leaf(346, 112, 168, true)}
      ${leaf(346, 150, 152)}
      ${leaf(350, 188, 160)}
      ${leaf(350, 226, 148)}
      ${leaf(346, 266, 166, true)}
      <text x="112" y="245" fill="#fff3de" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.6" opacity="0.8">DAY 03</text>
      <text x="44" y="338" fill="#fff3de" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.5" opacity="0.68">YEAR / MONTH / DAY / SOURCE / LEAF</text>`,
    );
  },
  terminal() {
    const rows = [0, 1, 2, 3, 4]
      .map((i) => {
        const y = 158 + i * 27;
        return `<g>
          <rect x="74" y="${y}" width="${i % 2 ? 22 : 36}" height="5" rx="2.5" fill="#fff3de" opacity="0.55"/>
          <rect x="${i % 2 ? 105 : 119}" y="${y}" width="${i === 3 ? 122 : 162}" height="5" rx="2.5" fill="#fff3de" opacity="${i === 3 ? 0.85 : 0.3}"/>
          ${i === 3 ? `<rect x="72" y="${y - 6}" width="208" height="17" rx="4" fill="none" stroke="#ffe0bb" opacity="0.8"/>` : ""}
        </g>`;
      })
      .join("");
    const phoneRows = [0, 1, 2, 3, 4, 5]
      .map((i) => `<g><circle cx="408" cy="${128 + i * 28}" r="2.3" fill="${i === 3 ? "#ffe0bb" : "#fff3de"}" opacity="0.8"/><rect x="420" y="${125 + i * 28}" width="${i === 3 ? 52 : 40 + (i % 2) * 14}" height="4" rx="2" fill="#fff3de" opacity="${i === 3 ? 0.85 : 0.38}"/></g>`)
      .join("");
    return frame(
      art.p || {},
      "terminal",
      `<g>
        <path d="M340 201c18 0 16-54 48-54" fill="none" stroke="#ffe0bb" stroke-width="1.3" stroke-dasharray="3 6" opacity="0.8"/>
        <circle cx="348" cy="201" r="4" fill="#ffe0bb"/><circle cx="357" cy="201" r="2.3" fill="#fff3de" opacity="0.7"/><circle cx="365" cy="201" r="2.3" fill="#fff3de" opacity="0.5"/>
        <g>
          <rect x="44" y="98" width="298" height="224" rx="12" fill="#12162a" fill-opacity="0.48" stroke="#fff3de" stroke-opacity="0.55"/>
          <path d="M44 130h298" stroke="#fff3de" stroke-opacity="0.28"/>
          <circle cx="62" cy="114" r="3.4" fill="#fff3de" opacity="0.55"/><circle cx="73" cy="114" r="3.4" fill="#fff3de" opacity="0.35"/><circle cx="84" cy="114" r="3.4" fill="#fff3de" opacity="0.25"/>
          <text x="302" y="118" fill="#fff3de" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="9" letter-spacing="1.4" opacity="0.55">RUNNER / LOCAL</text>
          <text x="70" y="157" fill="#ffe0bb" font-family="'JetBrains Mono', monospace" font-size="15">&gt;_</text>
          ${rows}
          <text x="70" y="300" fill="#fff3de" font-family="'JetBrains Mono', monospace" font-size="9" letter-spacing="1.3" opacity="0.55">WORKSPACE  SESSION  RUN</text>
        </g>
        <g>
          <rect x="392" y="76" width="116" height="270" rx="18" fill="#12162a" fill-opacity="0.5" stroke="#fff3de" stroke-opacity="0.6"/>
          <path d="M430 90h40" stroke="#fff3de" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round"/>
          ${phoneRows}
          <rect x="398" y="318" width="104" height="1" fill="#fff3de" opacity="0.25"/>
          <text x="450" y="334" fill="#fff3de" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="8" letter-spacing="1.1" opacity="0.6">SEQ 014</text>
        </g>
        <rect x="446" y="188" width="46" height="18" rx="9" fill="#ffe0bb"/>
        <text x="469" y="201" fill="#2c2340" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="9" font-weight="600">+3</text>
      </g>`,
    );
  },
  radar() {
    const hits = [
      [338, 146, 4.2, true],
      [210, 134, 3.3, false],
      [378, 258, 3.6, true],
      [226, 304, 3, false],
      [176, 242, 2.8, true],
      [300, 250, 2.4, false],
    ];
    return frame(
      art.p || {},
      "radar",
      `<g>
        <g fill="none" stroke="#fff3de">
          <circle cx="278" cy="204" r="46" stroke-opacity="0.45"/><circle cx="278" cy="204" r="90" stroke-opacity="0.3"/>
          <circle cx="278" cy="204" r="134" stroke-opacity="0.2"/><circle cx="278" cy="204" r="174" stroke-opacity="0.12" stroke-dasharray="2 7"/>
          <path d="M278 204L432 92" stroke="#ffe0bb" stroke-width="1.8" opacity="0.9"/>
          <path d="M432 92A174 174 0 0 0 413 57" stroke="#ffe0bb" stroke-width="2" opacity="0.55"/>
          <path d="M278 30v348M104 204h348" stroke-opacity="0.16" stroke-dasharray="2 6"/>
        </g>
        <circle cx="278" cy="204" r="5.5" fill="#ffe0bb"/>
        ${hits
          .map(
            ([x, y, r, accent]) =>
              `<circle cx="${x}" cy="${y}" r="${r}" fill="${accent ? "#ffe0bb" : "#fff3de"}" opacity="${accent ? 0.95 : 0.65}"/><circle cx="${x}" cy="${y}" r="${r + 6}" fill="none" stroke="#fff3de" stroke-width="1" opacity="0.28"/>`,
          )
          .join("")}
        <path d="M348 338h168" stroke="#fff3de" stroke-opacity="0.35"/>
        <path d="M348 338v8m28-8v5m28-5v8m28-8v5m28-5v8m28-8v5m28-5v8" stroke="#fff3de" stroke-opacity="0.55"/>
        <text x="338" y="157" fill="#fff3de" font-family="'JetBrains Mono', monospace" font-size="9" opacity="0.75">VOL 22k</text>
        <text x="398" y="286" fill="#fff3de" font-family="'JetBrains Mono', monospace" font-size="9" opacity="0.75">WEAK 2</text>
        <text x="44" y="338" fill="#fff3de" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.5" opacity="0.68">SCORE / VETO / VERDICT</text>
      </g>`,
    );
  },
  tracks() {
    const lanes = [
      { y: 118, amp: 28, phase: 1.2, label: "V", dim: false },
      { y: 174, amp: 24, phase: 3.4, label: "G", dim: false },
      { y: 230, amp: 20, phase: 5.1, label: "B", dim: true },
      { y: 286, amp: 26, phase: 7.3, label: "D", dim: false },
    ];
    const paths = lanes
      .map(
        (l, i) => `<g>
          <circle cx="76" cy="${l.y}" r="15" fill="none" stroke="#fff3de" stroke-opacity="0.55"/>
          <text x="76" y="${l.y + 4}" text-anchor="middle" fill="${l.dim ? "#fff3de" : "#ffe0bb"}" font-family="'JetBrains Mono', monospace" font-size="11" opacity="${l.dim ? 0.55 : 0.95}">${l.label}</text>
          <path d="M104 ${l.y}h404" stroke="#fff3de" stroke-opacity="0.18" stroke-dasharray="2 6"/>
          <path d="${wavePath(108, 504, l.y, l.amp, l.phase)}" fill="none" stroke="${i === 0 ? "#ffe0bb" : "#fff3de"}" stroke-opacity="${l.dim ? 0.28 : i === 0 ? 0.95 : 0.72}" stroke-width="${i === 0 ? 2 : 1.5}" stroke-linecap="round"/>
        </g>`,
      )
      .join("");
    return frame(
      art.p || {},
      "tracks",
      `<g>
        ${paths}
        <path d="M318 88v250" stroke="#ffe0bb" stroke-width="1.6" opacity="0.9"/>
        <path d="M313 88h10l-5-8zM313 338h10l-5 8z" fill="#ffe0bb"/>
        <path d="M104 320h404" stroke="#fff3de" stroke-opacity="0.32"/>
        <path d="M104 320v-6m25 6v-4m25 4v-6m25 6v-4m25 4v-6m25 6v-4m25 4v-6m25 6v-4m25 4v-6m25 6v-4m25 4v-6m25 6v-4m25 4v-6m25 6v-4m25 4v-6m25 6v-4" stroke="#fff3de" stroke-opacity="0.5"/>
        <text x="44" y="354" fill="#fff3de" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.5" opacity="0.68">44.1 kHz / 16-bit / FRAME-ALIGNED</text>
      </g>`,
    );
  },
  signal() {
    const chunks = [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const x = 88 + i * 55;
      const state = i < 4 ? "done" : i === 4 ? "busy" : "wait";
      return `<g>
        <rect x="${x}" y="316" width="42" height="28" rx="6" fill="${state === "done" ? "#ffe0bb" : "none"}" fill-opacity="${state === "done" ? 0.95 : 0}" stroke="${state === "wait" ? "#fff3de" : "#ffe0bb"}" stroke-opacity="${state === "wait" ? 0.35 : 0.95}" stroke-width="${state === "busy" ? 1.9 : 1.3}" stroke-dasharray="${state === "busy" ? "4 4" : "none"}"/>
        ${state === "done" ? `<path d="M${x + 13} 330l6 6 10-12" fill="none" stroke="${shade(art.current || "#a36b23", -65)}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` : `<text x="${x + 21}" y="335" text-anchor="middle" fill="#fff3de" opacity="${state === "busy" ? 0.9 : 0.35}" font-family="'JetBrains Mono', monospace" font-size="9">${String(i + 1).padStart(2, "0")}</text>`}
      </g>`;
    }).join("");
    return frame(
      art.p || {},
      "signal",
      `<g>
        <g fill="none" stroke="#fff3de">
          <circle cx="280" cy="176" r="88" stroke-opacity="0.16" stroke-dasharray="3 8"/>
          <path d="M184 118a126 126 0 0 0 0 116M376 118a126 126 0 0 1 0 116" stroke-opacity="0.32"/>
          <path d="M158 100a164 164 0 0 0 0 152M402 100a164 164 0 0 1 0 152" stroke-opacity="0.16" stroke-dasharray="2 7"/>
          <path d="M110 176c34 0 44-56 84-56M450 176c-34 0-44 56-84 56" stroke-opacity="0.28"/>
        </g>
        <rect x="238" y="102" width="84" height="148" rx="30" fill="#2c2114" fill-opacity="0.48" stroke="#fff3de" stroke-opacity="0.8" stroke-width="1.6"/>
        <circle cx="280" cy="150" r="18" fill="none" stroke="#ffe0bb" stroke-width="1.4"/>
        <path d="M273 150v0m7-7v14m7-10v6" stroke="#ffe0bb" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="280" cy="222" r="4" fill="#ffe0bb"/>
        <path d="M262 198h36" stroke="#fff3de" stroke-opacity="0.35"/>
        <path d="M280 282v14" stroke="#ffe0bb" stroke-width="1.3" stroke-dasharray="3 5"/>
        ${chunks}
        <text x="44" y="372" fill="#fff3de" font-family="'JetBrains Mono', monospace" font-size="9" letter-spacing="1.3" opacity="0.62">BEGIN / CHUNK(offset) / ACK / END</text>
      </g>`,
    );
  },
  cycle() {
    const heights = [72, 58, 84, 112, 96, 74, 88, 124, 104, 82, 96, 116];
    const bars = heights
      .map(
        (h, i) =>
          `<rect x="${66 + i * 36}" y="${316 - h}" width="18" height="${h}" rx="3" fill="#fff3de" opacity="${i === 8 ? 0.16 : 0.24}" stroke="#fff3de" stroke-opacity="0.3"/>`,
      )
      .join("");
    const pts = heights.map((h, i) => [75 + i * 36, 300 - h * 0.78]);
    const line = pts.map(([x, y], i) => (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1)).join(" ");
    return frame(
      art.p || {},
      "cycle",
      `<g>
        <g stroke="#fff3de" stroke-opacity="0.14">
          <path d="M48 124h464M48 168h464M48 212h464M48 256h464M48 316h464"/>
        </g>
        <rect x="44" y="178" width="472" height="54" fill="#ffe0bb" opacity="0.08"/>
        <path d="M44 205h472" stroke="#ffe0bb" stroke-opacity="0.4" stroke-dasharray="4 6"/>
        ${bars}
        <path d="${line}" fill="none" stroke="#ffe0bb" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
        ${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 7 || i === 11 ? 4 : 2.4}" fill="${i === 7 || i === 11 ? "#ffe0bb" : "#fff3de"}" opacity="${i === 7 || i === 11 ? 0.95 : 0.65}"/>`).join("")}
        <path d="M126 294l24 24m-24 0l24-24" stroke="#fff3de" stroke-opacity="0.55" stroke-width="1.2"/>
        <text x="44" y="350" fill="#fff3de" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.4" opacity="0.68">FACTS / NARRATIVE / DAILY OVERLAY</text>
        <text x="516" y="350" fill="#fff3de" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.4" opacity="0.68">28 CHECKS</text>
      </g>`,
    );
  },
};

export function cover(p) {
  art.p = p;
  art.current = p.color;
  const markup = (art[p.cover] || art.wave)();
  art.p = null;
  art.current = null;
  return markup;
}
