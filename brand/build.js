'use strict';
// Generates the Banash mascot SVGs: node brand/build.js
const fs = require('fs');
const path = require('path');

const C = {
  line: '#4a2410',
  fur: '#c8722e',
  furLight: '#e69552',
  furDark: '#94501c',
  cream: '#f8dcae',
  creamShade: '#e6b77c',
  skin: '#edbb84',
  scarf: '#e0353f',
  scarfDark: '#a31f2a',
  scarfLight: '#ff6f75',
  leaf: '#5bb83c',
  leafLight: '#9ad85a',
  leafDark: '#2f7a22',
  stem: '#7a4a1c',
};

const defs = `<defs>
  <radialGradient id="fur" cx="40%" cy="30%" r="75%">
    <stop offset="0" stop-color="${C.furLight}"/><stop offset="0.6" stop-color="${C.fur}"/><stop offset="1" stop-color="${C.furDark}"/>
  </radialGradient>
  <radialGradient id="cream" cx="45%" cy="35%" r="70%">
    <stop offset="0" stop-color="#fff0d4"/><stop offset="0.7" stop-color="${C.cream}"/><stop offset="1" stop-color="${C.creamShade}"/>
  </radialGradient>
  <linearGradient id="leaf" x1="0" y1="1" x2="1" y2="0">
    <stop offset="0" stop-color="${C.leafDark}"/><stop offset="0.5" stop-color="${C.leaf}"/><stop offset="1" stop-color="${C.leafLight}"/>
  </linearGradient>
  <linearGradient id="scarf" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${C.scarfLight}"/><stop offset="0.45" stop-color="${C.scarf}"/><stop offset="1" stop-color="${C.scarfDark}"/>
  </linearGradient>
  <linearGradient id="banana" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#fff38a"/><stop offset="0.6" stop-color="#ffd43a"/><stop offset="1" stop-color="#d99a1a"/>
  </linearGradient>
</defs>`;

const OUT = `stroke="${C.line}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

// A limb: outline stroke under a fur stroke along the same path.
function limb(d, w = 20) {
  return `<path d="${d}" fill="none" stroke="${C.line}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${d}" fill="none" stroke="url(#fur)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${d}" fill="none" stroke="${C.furLight}" stroke-opacity="0.35" stroke-width="${w * 0.3}" stroke-linecap="round" transform="translate(-3,-2)"/>`;
}

// Hand at (x, y), rotated so fingers point along `deg` (0 = up). kind: open | relaxed | grip
function hand(x, y, deg, kind) {
  let fingers = '';
  if (kind === 'open') {
    for (const [fx, fy, r] of [[-11, -14, -22], [-4, -19, -7], [4, -19, 7], [11, -14, 22]]) {
      fingers += `<ellipse cx="${fx}" cy="${fy}" rx="4.6" ry="9" transform="rotate(${r} ${fx} ${fy})" fill="${C.skin}" ${OUT}/>`;
    }
    fingers += `<ellipse cx="-16" cy="2" rx="4.4" ry="8" transform="rotate(-60 -16 2)" fill="${C.skin}" ${OUT}/>`;
  } else if (kind === 'relaxed') {
    for (const [fx, fy] of [[-8, 9], [-2, 11], [4, 11], [9, 8]]) {
      fingers += `<ellipse cx="${fx}" cy="${fy}" rx="4" ry="7" fill="${C.skin}" ${OUT}/>`;
    }
  }
  const palm = `<ellipse cx="0" cy="0" rx="13" ry="12" fill="${C.skin}" ${OUT}/>`;
  const palmFill = `<ellipse cx="0" cy="0" rx="11" ry="10" fill="${C.skin}"/>`;
  let grip = '';
  if (kind === 'grip') {
    for (const fy of [-6, 0, 6]) {
      grip += `<ellipse cx="7" cy="${fy}" rx="8" ry="3.8" fill="${C.skin}" ${OUT}/>`;
    }
    grip += `<ellipse cx="-8" cy="-6" rx="4" ry="7" transform="rotate(30 -8 -6)" fill="${C.skin}" ${OUT}/>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(${deg})">${palm}${fingers}${palmFill}${grip}</g>`;
}

function foot(x, y, dir) {
  const s = dir;
  let toes = '';
  for (const tx of [6, 14, 22]) {
    toes += `<ellipse cx="${tx * s}" cy="9" rx="5" ry="5.5" fill="${C.skin}" ${OUT}/>`;
  }
  return `<g transform="translate(${x} ${y})"><ellipse cx="${6 * s}" cy="3" rx="22" ry="10" fill="${C.skin}" ${OUT}/>${toes}<ellipse cx="${4 * s}" cy="2" rx="18" ry="7" fill="${C.skin}"/></g>`;
}

const tail = `<path d="M176 318 C108 334 66 286 68 206 C70 140 82 92 110 84 C134 78 140 102 122 108" fill="none" stroke="${C.line}" stroke-width="20" stroke-linecap="round"/>
<path d="M176 318 C108 334 66 286 68 206 C70 140 82 92 110 84 C134 78 140 102 122 108" fill="none" stroke="url(#fur)" stroke-width="12" stroke-linecap="round"/>`;

function legs(spread) {
  const s = spread || 0;
  return (
    limb(`M184 318 Q${166 - s} 356 ${172 - s} 398`, 27) +
    limb(`M218 318 Q${236 + s} 356 ${230 + s} 398`, 27) +
    foot(170 - s, 404, -1) +
    foot(232 + s, 404, 1)
  );
}

const torso = `<path d="M162 226 C150 262 156 312 170 330 C186 344 216 344 232 330 C246 312 252 262 240 226 Z" fill="url(#fur)" ${OUT}/>
<ellipse cx="201" cy="290" rx="28" ry="40" fill="url(#cream)"/>`;

const scarf = `<path d="M156 210 Q132 214 108 228 Q104 246 112 252 Q134 238 160 236 Z" fill="url(#scarf)" ${OUT}/>
<path d="M158 222 Q138 238 126 262 Q138 270 146 266 Q156 246 170 234 Z" fill="url(#scarf)" ${OUT}/>
<path d="M146 206 Q201 236 256 206 Q262 220 256 232 Q201 258 146 232 Q140 220 146 206 Z" fill="url(#scarf)" ${OUT}/>
<path d="M156 216 Q201 240 246 216" fill="none" stroke="${C.scarfLight}" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
<path d="M160 230 Q201 248 242 230" fill="none" stroke="${C.scarfDark}" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>
<ellipse cx="160" cy="226" rx="13" ry="12" fill="url(#scarf)" ${OUT}/>`;

function ears() {
  const ear = (x) =>
    `<circle cx="${x}" cy="150" r="27" fill="url(#fur)" ${OUT}/><circle cx="${x}" cy="151" r="16" fill="${C.creamShade}"/><circle cx="${x + (x < 200 ? 2 : -2)}" cy="152" r="10" fill="${C.cream}"/>`;
  return ear(128) + ear(274);
}

function head(mouth) {
  const mask = [
    ['circle', 'cx="180" cy="142" r="27"'],
    ['circle', 'cx="222" cy="142" r="27"'],
    ['ellipse', 'cx="201" cy="180" rx="44" ry="32"'],
  ];
  const maskLine = mask.map(([t, a]) => `<${t} ${a} fill="${C.creamShade}" stroke="${C.furDark}" stroke-width="3"/>`).join('');
  const maskFill = mask.map(([t, a]) => `<${t} ${a} fill="url(#cream)"/>`).join('');
  const eye = (x, dir) =>
    `<ellipse cx="${x}" cy="143" rx="14" ry="17" fill="#fff" stroke="${C.line}" stroke-width="3"/>
     <ellipse cx="${x + dir}" cy="145" rx="9" ry="11" fill="#7a3e16"/>
     <ellipse cx="${x + dir}" cy="146" rx="5.5" ry="7" fill="#2a1206"/>
     <circle cx="${x + dir + 3}" cy="140" r="3.4" fill="#fff"/>
     <circle cx="${x + dir - 3}" cy="150" r="1.5" fill="#fff" opacity="0.8"/>`;
  const brows = `<path d="M166 120 Q178 112 191 119" fill="none" stroke="${C.furDark}" stroke-width="4" stroke-linecap="round"/>
<path d="M211 119 Q224 112 236 120" fill="none" stroke="${C.furDark}" stroke-width="4" stroke-linecap="round"/>`;
  const nose = `<path d="M192 166 Q201 160 210 166 Q208 175 201 176 Q194 175 192 166 Z" fill="${C.furDark}" stroke="${C.line}" stroke-width="2"/>
<circle cx="197" cy="169" r="1.8" fill="${C.line}"/><circle cx="205" cy="169" r="1.8" fill="${C.line}"/>
<path d="M196 164 Q200 162 204 164" stroke="#fff" stroke-opacity="0.5" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  let m;
  if (mouth === 'open') {
    m = `<path d="M174 186 Q201 192 228 186 Q224 216 201 218 Q178 216 174 186 Z" fill="#7a1e1a" ${OUT}/>
<path d="M178 188 Q201 193 224 188 L222 194 Q201 198 180 194 Z" fill="#fff"/>
<path d="M186 210 Q201 200 216 210 Q210 217 201 217 Q192 217 186 210 Z" fill="#ef7a7a"/>
<path d="M170 184 Q168 180 171 177 M232 184 Q234 180 231 177" stroke="${C.line}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  } else {
    m = `<path d="M178 188 Q201 206 224 188" fill="none" stroke="${C.line}" stroke-width="4" stroke-linecap="round"/>
<path d="M174 186 Q172 182 175 179 M228 186 Q230 182 227 179" stroke="${C.line}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  }
  const cheeks = `<ellipse cx="164" cy="178" rx="10" ry="6" fill="#f08a6a" opacity="0.35"/><ellipse cx="238" cy="178" rx="10" ry="6" fill="#f08a6a" opacity="0.35"/>`;
  return `${ears()}
<ellipse cx="201" cy="150" rx="70" ry="64" fill="url(#fur)" ${OUT}/>
<path d="M160 102 Q201 86 242 102" fill="none" stroke="${C.furLight}" stroke-width="6" stroke-linecap="round" opacity="0.5"/>
${maskLine}${maskFill}${cheeks}${eye(180, 1)}${eye(222, 1)}${brows}${nose}${m}`;
}

const leafShape = 'M0 0 C-12 -10 -12 -34 4 -46 C18 -32 16 -10 0 0 Z';
const sprout = `<path d="M201 90 Q199 78 206 66" fill="none" stroke="${C.line}" stroke-width="9" stroke-linecap="round"/>
<path d="M201 90 Q199 78 206 66" fill="none" stroke="${C.stem}" stroke-width="5" stroke-linecap="round"/>
<g transform="translate(203 74) rotate(-42)"><path d="${leafShape}" fill="url(#leaf)" ${OUT}/><path d="M0 -2 Q2 -24 3 -40" stroke="${C.leafDark}" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>
<g transform="translate(205 76) rotate(48) scale(0.85)"><path d="${leafShape}" fill="url(#leaf)" ${OUT}/><path d="M0 -2 Q2 -24 3 -40" stroke="${C.leafDark}" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;

const banana = `<g transform="translate(262 196) rotate(14)">
  <path d="M-8 4 C-12 -20 -8 -40 0 -50 C10 -40 12 -20 8 4 Z" fill="#fff6d0" ${OUT}/>
  <path d="M-4 -40 Q0 -46 4 -40" stroke="#e8d79a" stroke-width="3" fill="none"/>
  <path d="M-8 0 C-20 -6 -30 -16 -32 -26 C-22 -22 -14 -14 -6 -10 Z" fill="url(#banana)" ${OUT}/>
  <path d="M8 0 C20 -6 30 -16 32 -26 C22 -22 14 -14 6 -10 Z" fill="url(#banana)" ${OUT}/>
  <path d="M-10 2 C-12 22 -6 36 0 40 C6 36 12 22 10 2 Z" fill="url(#banana)" ${OUT}/>
  <path d="M-2 -6 C-6 -18 -2 -26 2 -24 C6 -18 6 -10 2 -4 Z" fill="url(#banana)" ${OUT}/>
  <path d="M0 40 L0 46" stroke="#5a3a10" stroke-width="5" stroke-linecap="round"/>
</g>`;

const POSES = {
  idle: {
    title: 'Banash - idle',
    mouth: 'smile',
    back: limb('M168 236 Q134 258 150 300', 20) + hand(156, 304, 210, 'grip'),
    front: limb('M234 236 Q258 270 254 316', 20) + hand(254, 324, 175, 'relaxed'),
    legs: legs(0),
  },
  wave: {
    title: 'Banash - waving hello',
    mouth: 'open',
    back: limb('M168 236 Q148 272 150 318', 20) + hand(150, 326, 185, 'relaxed'),
    front: limb('M234 236 Q284 246 300 196', 20) + hand(304, 180, 18, 'open'),
    legs: legs(6),
  },
  banana: {
    title: 'Banash - banana snack',
    mouth: 'open',
    back: limb('M168 236 Q148 272 150 318', 20) + hand(150, 326, 185, 'relaxed'),
    front: '',
    top: limb('M234 236 Q284 262 266 216', 20) + banana + hand(262, 206, -10, 'grip'),
    legs: legs(2),
  },
};

function figure(p) {
  return `${tail}${p.legs}${torso}${p.back}${p.front}${scarf}${head(p.mouth)}${sprout}${p.top || ''}`;
}

function svg(viewBox, w, h, title, body, shadow) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${w}" height="${h}">
<title>${title}</title>
${defs}
${shadow ? '<ellipse cx="201" cy="414" rx="90" ry="12" fill="#1a3a22" opacity="0.18"/>' : ''}
${body}
</svg>
`;
}

const dir = __dirname;
const files = [];
for (const [name, p] of Object.entries(POSES)) {
  const f = `banash-${name}.svg`;
  fs.writeFileSync(path.join(dir, f), svg('40 18 300 410', 600, 820, p.title, figure(p), true));
  files.push(f);
}
fs.writeFileSync(
  path.join(dir, 'banash-icon.svg'),
  svg('78 14 248 248', 496, 496, 'Banash - head icon', `${tail}${torso}${scarf}${head('open')}${sprout}`, false),
);
files.push('banash-icon.svg');
console.log('Wrote ' + files.join(', '));
