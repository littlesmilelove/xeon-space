// One coordinate system for the dial, the machined case, the buttons and the tuning knob.
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
function gradient(id, colors, vertical = true) {
  return `<linearGradient id="${id}" ${vertical ? 'x2="0" y2="1"' : 'x2="1" y2="0"'}>${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
}
const defs = `<defs>
  ${gradient('body', ['ffa256', 'ee5517', 'e84c0d', 'd94710', 'c43200', '912403'])}
  ${gradient('face', ['ff7a37', 'ff7029', 'fa6424', 'f45b1c', 'f0521b'])}
  ${gradient('plastic', ['fff8d9', 'f9efda', 'f1e5cf', 'eadcc0'])}
  ${gradient('key', ['faf4e4', 'fff9e8', 'e1d8bf'])}
  ${gradient('seal', ['81290b', 'c74314', 'ff955b'])}
  ${gradient('glass', ['100f0e', '2b2823', '24211c', '191815'])}
  ${gradient('bezel', ['160f0b', '35312b', '605849'])}
  ${gradient('mesh', ['464642', '343531', '262722', '181914'])}
  ${gradient('steel', ['767166', 'f6eee0', 'bebbb1', 'e7e5de', '6a6a60'])}
  ${gradient('steelX', ['706d64', 'bfb9ae', 'fffffc', 'aaa79e', '6d6a60'], false)}
  ${gradient('orange', ['ff9354', 'fd5922', 'd4470d'])}
  <radialGradient id="cone"><stop stop-color="#000" stop-opacity=".45"/><stop offset=".27" stop-color="#181716" stop-opacity=".22"/><stop offset=".55" stop-color="#090908" stop-opacity=".78"/><stop offset=".8" stop-opacity=".85"/><stop offset="1" stop-color="#28261e" stop-opacity=".2"/></radialGradient>
  <radialGradient id="lamp"><stop stop-color="#fffccc"/><stop offset=".32" stop-color="#ffcd74"/><stop offset="1" stop-color="#ff6624"/></radialGradient>
  <pattern id="grille" width="8.4" height="9.7" patternUnits="userSpaceOnUse">
    <path fill="#99958a" d="M1.3 2h5.8v1a2.9 2.9 0 0 1-5.8 0zM-2.9 7h5.8v.6a2.9 2.9 0 0 1-5.8 0zM5.5 7h5.8v.6a2.9 2.9 0 0 1-5.8 0z" opacity=".54"/>
    <g fill="#10100e"><circle cx="4.2" cy="2.6" r="2.9"/><circle cx="0" cy="7.3" r="2.9"/><circle cx="8.4" cy="7.3" r="2.9"/></g>
  </pattern>
  <filter id="lift" x="-30%" y="-40%" width="170%" height="200%"><feDropShadow dx="2" dy="5" stdDeviation="3.1" flood-color="#421500" flood-opacity=".52"/></filter>
  <filter id="halo" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>
  <clipPath id="screen"><rect x="386" y="153" width="333" height="137" rx="14"/></clipPath>
</defs>`;

function metalKnob() {
  return `<g transform="translate(649 388)">
    ${each(37, (i) => `<path d="M0 -77v${i % 6 === 0 ? 9 : 5}" stroke="#5a240e" stroke-width="${i % 6 === 0 ? 2.2 : 1.15}" transform="rotate(${i * 7.5 - 135})"/>`)}
    <circle cy="4" r="64" fill="#9e3109" filter="url(#lift)"/>
    <circle r="63" fill="url(#bezel)"/><circle cy="-1" r="60" fill="url(#steelX)"/>
    ${each(120, (i) => `<path d="M0 -60v7" stroke="#201b15" opacity=".52" stroke-width="1.4" transform="rotate(${i * 3})"/>`)}
    <circle cy="-4" r="55.5" fill="url(#steel)" stroke="#605f53"/>
    <circle cy="-5" r="53.5" fill="#d8d4c7" stroke="#fdf6e8" stroke-width="1.8"/>
    <g transform="translate(0 -5)">
      ${each(180, (i) => {
        const a = (i * Math.PI) / 90;
        const l = 157 + 37 * Math.cos(2 * a + 0.5) + 42 * Math.sin(4 * a + 1) + 13 * Math.sin(6 * a);
        return `<path transform="rotate(${i * 2})" d="M0 0L-1 -52H1Z" fill="rgb(${l | 0} ${(l - 4) | 0} ${(l - 11) | 0})"/>`;
      })}
      ${each(32, (i) => `<circle r="${16 + i * 1.1}" stroke="#675c4d" fill="none" opacity=".19" stroke-width=".38"/>`)}
      <g class="indicator"><rect x="-3" y="-51" width="6" height="18" rx="2" fill="#3a3029"/><rect x="-2" y="-51" width="4" height="17" rx="1" fill="#fb581c"/></g>
    </g>
  </g>`;
}

const keys = [
  '<path d="M-11 -10h4v20h-4zm6 10 16-10v20z"/>',
  '<path class="start" d="M-7 -12 12 0-7 12z"/><path class="stop" d="M-9 -11h6v22h-6zm12 0h6v22H3z"/>',
  '<path d="M11 -10H7v20h4zM5 0l-16-10v20z"/>',
];
const buttons = `<g transform="translate(389 357)">
  <rect x="-4" y="-4" width="177" height="68" rx="12" fill="url(#seal)" stroke="#d7400b"/>
  <rect x="-1" y="-2" width="171" height="63" rx="9" fill="#3a241c"/>
  ${each(
    3,
    (i) => `<g transform="translate(${i * 56 + 2},1)"><g class="physical key${i}">
    <rect width="52" height="57" rx="6" fill="#9d8a72"/><rect width="52" height="53" rx="6" fill="url(#plastic)"/>
    <rect width="50" x="1" height="48" rx="5" fill="url(#key)" stroke="#fff7de"/>
    <g fill="#272620" transform="translate(26 25)">${keys[i]}</g></g></g>`,
  )}
</g>`;

const cabinet = `<g>
  <g fill="url(#bezel)"><rect x="104" y="481" width="85" height="28" rx="9"/><rect x="588" y="481" width="85" height="28" rx="9"/></g>
  <g transform="translate(678 113)">
    <g transform="rotate(11)"><rect x="-415" y="-5" width="208" height="7" rx="2" fill="url(#steel)"/><rect x="-222" y="-7" width="221" height="11" rx="1" fill="url(#steel)"/>
    <rect x="-226" y="-8" width="9" height="13" rx="1" fill="url(#steel)" stroke="#747266"/><rect x="-423" y="-8" rx="4" width="22" height="13" fill="url(#steel)" stroke="#68655a"/></g>
    <circle r="16" fill="url(#steelX)"/><rect x="-23" y="-2" width="46" height="13" rx="4" fill="url(#steelX)"/>
  </g>
  <rect x="86" y="101" width="93" height="24" rx="6" fill="url(#bezel)"/>
  ${each(24, (i) => `<path d="M${92 + i * 3.5} 105v10" stroke="#737065" stroke-width="1.6"/>`)}
  <rect x="195" y="106" width="49" height="10" rx="4" fill="url(#steel)"/>
  <rect x="20" y="113" width="734" height="384" rx="49" fill="url(#body)" stroke="#ae3b0c" stroke-width="1.2"/>
  <rect x="21" y="112" width="732" height="376" rx="48" fill="url(#face)" stroke="#ffbb7c" stroke-width="2"/>
  <rect x="24" y="115" width="726" height="369" rx="44" stroke="#ffbb77" stroke-width="2" fill="none" opacity=".46"/>
  <rect x="33" y="125" width="708" height="352" rx="35" fill="none" stroke="#ae3307" stroke-width="1.2" opacity=".5"/>
  <rect x="33" y="126.5" width="708" height="352" rx="35" fill="none" stroke="#ffb366" opacity=".6"/>
  <image href="/art/grain.png" x="36" y="127" width="700" height="344" preserveAspectRatio="none" opacity=".085" style="mix-blend-mode:soft-light"/>
  <circle cx="204" cy="302" r="157" fill="url(#seal)"/>
  <circle cx="204" cy="301" r="152" fill="#161616"/>
  <circle cx="204" cy="301" r="149" stroke="#454036" stroke-width="3" fill="url(#mesh)"/>
  <circle cx="204" cy="301" r="145" fill="url(#grille)"/><circle cx="204" cy="301" r="145" fill="url(#cone)" opacity=".56"/>
  <path d="M61 301a143 143 0 0 1 286 0" stroke="#e3dac6" stroke-opacity=".4" stroke-width="2" fill="none"/>
  <g transform="translate(204 302)" filter="url(#lift)">
   <circle r="31" fill="#11120f" stroke="#080905" stroke-width="2"/><circle r="28" fill="url(#mesh)" stroke="#686559"/>
   ${each(7, (i) => `<rect x="${i * 5 - 16.5}" width="3.3" height="${[9, 18, 27, 35, 21, 13, 7][i]}" y="${-[9, 18, 27, 35, 21, 13, 7][i] / 2}" rx="1.6" fill="#f36629"/>`)}
  </g>
  <rect x="377" y="144" width="351" height="157" rx="23" fill="url(#seal)"/>
  <rect x="381" y="148" width="343" height="148" rx="20" fill="url(#bezel)" stroke="#2d2116" stroke-width="2"/>
  <rect x="386" y="153" width="333" height="137" rx="15" fill="url(#glass)" stroke="#120f0e" stroke-width="2"/>
  <g clip-path="url(#screen)">
    <g fill="#ffc077" font-size="13" font-weight="650" letter-spacing="1.2"><text x="404" y="201">FM</text><text x="578" y="201">MHz</text></g>
    <text x="443" y="211" font-size="54" font-weight="550" letter-spacing="1.3" fill="#ffad62" id="freq">87.5</text>
    <g fill="#f49a4c" class="meter">${each(13, (i) => {
      const h = [5, 12, 21, 32, 19, 11, 25, 36, 26, 18, 8, 14, 6][i];
      return `<rect x="${632 + i * 5}" width="3" height="${h}" y="${194 - h / 2}" style="--d:-${i * 0.141}s" rx="1"/>`;
    })}</g>
    <path d="M404 224h296" stroke="#c6a680" opacity=".5"/>
    ${each(81, (i) => `<path d="M${406 + i * 3.65} 234v${i % 10 ? (i % 5 ? 6 : 11) : 16}" stroke="#ecdbb4" stroke-width="${i % 10 ? 1.1 : 2}"/>`)}
    ${each(5, (i) => `<text x="${417 + i * 68}" y="272" fill="#ebdcbf" font-size="14" text-anchor="middle">${88 + i * 5}</text>`)}
    <rect class="needle" x="405" y="228" width="3" height="50" fill="#ff642e"/>
    <path d="M405 150h144l-70 145H334zM560 150h27l-70 145h-27z" fill="white" opacity=".035"/>
    <path d="M386 155h335v22q-153 -19 -335 25z" fill="white" opacity=".04"/>
  </g>
  <g fill="#411f11"><text x="388" y="335" font-size="21" font-weight="900" letter-spacing="-.6">XEON</text><text font-size="11" x="458" y="335" font-weight="700" letter-spacing="2.2">STEREO FM</text>
    <g font-size="10" font-weight="750" letter-spacing="1.4"><text x="390" y="443">PREV</text><text x="453" y="443">PLAY</text><text x="514" y="443">NEXT</text><text x="631" y="461">TUNE</text></g>
  </g>
  ${buttons}${metalKnob()}
  <circle class="lamp" cx="708" cy="319" r="6" fill="url(#lamp)" stroke="#9f2f0c" stroke-width="2"/>
</g>`;

export function radio(t) {
  return `<div class="radio" style="--angle:-135deg;--shift:0px">
    <svg class="cabinet" viewBox="0 0 774 530" aria-hidden="true">${defs}${cabinet}</svg>
    <div class="hitkeys">${['prev', 'play', 'next'].map((v, i) => `<button type="button" data-action="${v}" aria-label="${[t('上一频道', 'Previous channel'), t('播放或暂停', 'Play or pause'), t('下一频道', 'Next channel')][i]}"></button>`).join('')}</div>
    <input class="knob" type="range" aria-label="${t('调频旋钮，拖动或用方向键换台', 'Tuning dial, drag or use the arrow keys')}" min="0" max="5" step="1" value="0">
    <div class="hint" aria-hidden="true"><svg viewBox="0 0 74 42" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 36C28 39 58 30 64 4m-7 6 8-8 4 12"/></svg>${t('转动换台', 'Turn to tune')}</div>
  </div>`;
}
