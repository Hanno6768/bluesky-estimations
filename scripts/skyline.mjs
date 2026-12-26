// Geometry is in the coordinate system of each client's reference photograph.
// Static SVG keeps the ink lines crisp at poster scale without a canvas runtime.
import { readFile, writeFile } from "node:fs/promises";

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const n = (x) => Math.round(x * 10) / 10;
const night = "#102c3e",
  ink = "#102d40",
  mid = "#6b8998",
  light = "#dfe7e5",
  paper = "#f7f4ea",
  shadow = "#28485a";
const stroke = (path, color = light, width = 1, fill = "none", attrs = "") =>
  `<path stroke="${color}" stroke-width="${width}" d="${path}" fill="${fill}" ${attrs}/>`;
const solid = (d, color) => `<path d="${d}" fill="${color}"/>`;
const group = (x, y, scale, body) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
let seed = 32167;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const dots = repeat(
  96,
  () =>
    `<circle fill="${random() > 0.4 ? ink : paper}" cx="${n(random() * 33)}" cy="${n(random() * 33)}" r="${n(0.15 + random() * 0.48)}"/>`,
);
const defs = `<defs>
 <pattern patternUnits="userSpaceOnUse" height="33" width="33" id="grit">${dots}</pattern>
 <pattern patternUnits="userSpaceOnUse" height="5" width="5" id="shade"><path stroke="#1c445c" stroke-width=".85" d="M0 0 5 5M0 2.5 2.5 5M2.5 0 5 2.5"/></pattern>
 <pattern patternUnits="userSpaceOnUse" height="6" width="14" id="stone"><path fill="#8da2a9" d="M0 0h14v6H0Z"/><path stroke="#193b4e" stroke-width=".75" d="M0 .5h14M0 3.5h14M1 1v2m7 0v3M4 5h2m2-3h3"/></pattern>
 <pattern patternUnits="userSpaceOnUse" width="8" height="8" id="glass"><path fill="#345d72" d="M0 0h8v8H0Z"/><path stroke="#8eb0bb" stroke-width=".65" d="M0 0h8v8H0Z M4 0v8"/></pattern>
 <linearGradient id="mirror"><stop stop-color="#18394d"/><stop offset=".34" stop-color="#90aebe"/><stop offset=".58" stop-color="#d7e7ea"/><stop offset=".8" stop-color="#7698ab"/><stop offset="1" stop-color="#1a3950"/></linearGradient>
</defs>`;

// Corinthia. Preserve the curved ribbons, off-centre glass seam and asymmetric crown.
function hotel() {
  const outline =
    "M231 640C232 558 272 379 346 248Q355 231 378 222Q383 181 410 162Q422 119 458 83L480 70L516 24Q528 16 553 19L554 52L592 55Q721 103 831 233L830 242Q918 344 951 494Q966 567 946 638L908 672L233 691Z";
  let s = stroke(outline, light, 4, "#d5e0e1");
  s += solid(
    "M590 58Q678 115 695 160Q790 188 831 235Q873 272 900 337Q978 491 947 614L639 601Q734 351 678 161Z",
    mid,
  );
  s += stroke(
    "M413 160Q424 118 458 86Q481 68 548 64L540 148Q443 147 413 160Z",
    night,
    4,
    "url(#glass)",
  );
  s += stroke(
    "M557 54L592 55Q735 108 829 230Q742 169 551 147ZM386 189Q406 144 548 148Q732 154 831 233M346 257Q386 203 541 207Q796 204 881 292",
    ink,
    4,
  );
  s += solid(
    "M590 75L630 80L652 95L589 90ZM588 102L653 109L667 121L587 119ZM586 128L675 138L682 151L585 145Z",
    shadow,
  );
  s += stroke(
    "M435 153Q451 87 488 70M481 148L512 67M415 146Q461 122 544 123M446 104Q486 91 546 92",
    mid,
    3,
  );
  s += stroke(
    "M407 160Q540 125 729 177L784 203L831 233M383 199Q428 170 537 169M752 185L807 250",
    ink,
    2,
  );
  const left = [346, 326, 310, 295, 282, 270, 258, 246, 240, 234, 231];
  const right = [860, 886, 904, 919, 933, 943, 950, 954, 955, 954, 948];
  for (let i = 0; i < 11; i++) {
    const x = left[i],
      end = right[i],
      y = 226 + i * 32 + i * i * 0.58;
    const x2 = 540 - i * 1.4;
    const bottom = y + (i > 7 ? 15 : 12);
    const offset = 58 - i * 0.9;
    const path = `M${x} ${n(y + offset)}Q${x + 20} ${n(y + 4)} ${x2} ${n(y)}Q${n(end - 106)} ${n(y - 3)} ${end} ${n(y + offset + 7)}v14Q${end - 118} ${n(bottom)} ${x2} ${n(bottom)}Q${x + 20} ${n(bottom + 5)} ${x - 5} ${n(bottom + offset)}Z`;
    s +=
      solid(path, ink) +
      stroke(
        `M${x} ${n(y + offset)}Q${x + 20} ${n(y + 4)} ${x2} ${n(y)}Q${n(end - 106)} ${n(y - 3)} ${end} ${n(y + offset + 7)}`,
        paper,
        6,
      );
    s += stroke(
      `M${x + 4} ${n(y + offset + 9)}Q${x + 20} ${n(y + 15)} ${x2} ${n(y + 11)}Q${end - 106} ${n(y + 8)} ${end - 2} ${n(y + offset + 16)}`,
      mid,
      8,
      "none",
      'stroke-dasharray="11 4"',
    );
  }
  s += solid("M547 65L581 65L568 617H527Z", night);
  s += stroke("M551 19L526 613M584 61L569 605M677 160Q766 344 647 601", light, 12);
  s += stroke("M548 149L569 148M542 184L574 185M541 201H570", mid, 8);
  s += solid("M235 651L610 638L612 703L232 708Z", "url(#glass)");
  s += stroke("M605 594L790 539L972 600L925 691L631 706Z", light, 5, "url(#glass)");
  s += stroke("M607 600L787 544L964 601M798 547L854 669M240 642L611 628", paper, 8);
  s += solid(outline, "url(#grit)");
  return `<g transform="translate(-225 -18)">${s}</g>`;
}

// NTC. The glass stops under an open crown, with six suspended cross beams.
function tower() {
  const glass = "M262 540Q250 401 283 278L366 277Q410 395 403 538Q353 556 262 540Z";
  let s = solid("M89 610L88 531Q116 467 262 466L374 535V607Z", mid);
  s += stroke("M271 472Q100 473 94 539V596H210V525Q218 491 287 488Z", light, 3, "url(#glass)");
  s += stroke(
    "M92 534Q130 456 269 472L275 488Q144 496 135 542M137 541L191 603M109 577L128 580",
    light,
    3,
    shadow,
  );
  s += stroke(glass, light, 2, "url(#mirror)");
  for (let i = 0; i < 25; i++) {
    const y = i * 10 + 278,
      x = 282 - Math.sin(i / 16) * 21,
      right = 368 + Math.sin(i / 18) * 35;
    s += stroke(
      `M${n(x)} ${y}Q322 ${y + 1 + i * 0.6} ${n(right)} ${y - 1}`,
      i > 15 ? ink : shadow,
      i > 15 ? 3 : 1.2,
    );
  }
  s += stroke(
    "M263 438Q319 460 399 438M265 459Q326 480 400 454M265 487Q325 505 402 477M267 518Q329 537 404 505",
    night,
    8,
  );
  s += stroke(
    "M262 457Q319 478 402 453M265 486Q324 507 403 479M265 518Q327 540 401 506",
    paper,
    4,
    "none",
    'stroke-dasharray="5 2"',
  );
  s += repeat(15, (i) =>
    stroke(`M${283 + 6 * i} 280Q${n(240 + 11 * i)} 394 ${n(261 + i * 10)} 540`, shadow, 0.65),
  );
  s += stroke("M257 530Q334 551 403 523V592Q340 614 263 594Z", light, 3, "url(#glass)");
  s += stroke("M305 129L320 119L336 133L328 156L309 157Z", light, 2, "url(#glass)");
  for (const [x1, x2, y] of [
    [303, 344, 191],
    [301, 348, 203],
    [300, 352, 216],
    [297, 357, 234],
    [294, 362, 248],
    [291, 367, 265],
    [288, 370, 275],
  ]) {
    s += stroke(`M${x1} ${y}Q330 ${y - 4} ${x2} ${y}L${x1} ${y + 3}Z`, light, 1, mid);
  }
  s += stroke("M315 141Q265 360 283 607M331 135Q425 318 406 602", paper, 8);
  s += stroke("M313 145Q262 358 280 606M336 141Q430 332 411 599", mid, 2.3);
  s += solid(glass, "url(#grit)");
  return `<g transform="translate(-87 -117)">${s}</g>`;
}
function gates(x, y, k) {
  return group(
    x,
    y,
    k,
    solid("M0 0 4-97H63l3 22h20l2-22h61L155 0Z", light) +
      solid("M2 0 6-94H62L64-77H88L91-94H149L154 0Z", "url(#stone)") +
      stroke(
        "M0-96H66V-90H0ZM87-96H152V-90H87ZM61-81H93V-75H61ZM59-70H94V0H59Z",
        shadow,
        1.8,
        light,
      ) +
      solid("M68-58H85V0H68Z", night) +
      stroke("M68-58H85L79-50V0M6-87H61M91-87H148", mid, 2) +
      stroke("M3-10 6-87H58M94-82H145L148-9", light, 2),
  );
}
function pyramid(x, y, w, h, ruin = false, dim = false) {
  const l = ruin ? w * 0.31 : w * 0.51,
    r = ruin ? w * 0.65 : w * 0.57;
  const edge = ruin ? `L${n(l + 6)} 1l5 3 6-1 2 4 8-1 2 4L${n(r)} 12` : `L${n(r)} 2`;
  const front = `M0 ${h}L${n(l)} 0${edge}L${n(w * 0.71)} ${h}Z`;
  const side = `M${n(r)} ${ruin ? 12 : 2}L${w} ${h}H${n(w * 0.71)}Z`;
  let s =
    solid(front, dim ? mid : light) +
    solid(side, dim ? shadow : "#4d6775") +
    solid(side, "url(#shade)") +
    solid(front, "url(#grit)");
  if (ruin) s += solid(front, "url(#stone)");
  s += stroke(`M0 ${h}L${n(l)} 0${edge}L${w} ${h}`, dim ? mid : paper, 1);
  if (!ruin) {
    s += solid(`M${n(l)} 0L${n(w * 0.29)} ${h}H0Z`, dim ? "#426175" : "#a4b6bc");
    s += stroke(`M${n(r)} 2L${n(w * 0.71)} ${h}M${n(l)} 0L${n(w * 0.29)} ${h}`, paper, 0.8);
  }
  return group(x, y - h, 1, s);
}

function span(x, y, k) {
  let s = stroke(
    "M0 49L45 7Q151-7 270 8L319 49H0ZM8 46L49 11Q158-2 268 11L309 46",
    light,
    2.4,
    shadow,
  );
  s += stroke(
    "M10 47 48 9 79 46 112 5 146 46 179 4 214 46 245 7 278 46M52 11 88 46 119 7M182 6 219 45 250 9M257 8 294 46",
    light,
    2,
  );
  s += stroke(
    "M46 9V47M79 8v38M113 5v42M146 4v43M179 4v43M214 4v43M245 7v40M271 10v37",
    light,
    1.45,
  );
  s += stroke("M0 48H320V56H0ZM0 44H320M0 41H320", light, 1, night);
  s += stroke("M1 52H319", mid, 4, "none", 'stroke-dasharray="2 5"');
  s += stroke("M-8 57H10L7 79H-6Z", light, 0.8, "url(#stone)");
  s += stroke("M0 64H9V78H0Z", mid, 1, "url(#shade)");
  return group(x, y, k, s);
}
function ferry() {
  return group(
    0,
    0,
    1,
    solid("M0 24L49 25 64 18 58 27 14 32 4 30Z", paper) +
      solid("M5 7 12 4 55 2 59 7 1 10Z", light) +
      stroke("M9 9V25M18 9V26M35 6V25M53 6V22M4 27H39L59 22", mid, 2) +
      stroke("M1 23H57M-5 30H4M-24 32H0", light, 1) +
      solid("M22 25V19Q25 14 29 20V25ZM39 24V17Q41 14 45 19V24Z", light),
  );
}
function camel(x, y, k) {
  const body =
    "M6 19Q7 11 17 12L24 5Q31-2 38 10L45 15C54 21 51 0 56-4L59-8 61-5 65-4 69 1 64 3 60 1C58 5 61 19 53 22L48 24 51 33 58 43 55 45 49 36 42 25 40 34 35 45 31 45 37 33 35 25Q26 28 17 24L13 34 19 44 14 45 9 36 10 27 4 32-1 44-5 44 0 32Z";
  const rider = "M24 9 25-4 30-7 35-5 38 3 45 4 46 6 36 5 35 10 41 14 38 23 36 23 36 16 29 13Z";
  return group(
    x,
    y,
    k,
    solid(body, ink) +
      stroke("M2 24Q3 15 11 14M58-1Q53 14 43 5M8 20Q6 25 1 27Q-5 29 -3 34", mid, 1.4) +
      solid(rider, ink) +
      solid("M28-7Q25-14 31-15Q39-14 34-7Z", ink),
  );
}
function shrubShape() {
  // Irregular overlapping canopies conceal the straight roofline along the bank.
  let canopy = "";
  for (let i = 0; i < 5; i++) {
    const x = i * 7,
      r = 6 + random() * 5,
      v = 4 + random() * 4;
    let d = `M${n(x - r)} ${n(v + 2)}`;
    for (let j = 0; j < 27; j++) {
      const a = (j / 26) * Math.PI;
      const radius = r * (0.82 + random() * 0.32);
      d += `L${n(x - radius * Math.cos(a))} ${n(v - radius * Math.sin(a))}`;
    }
    d += `Q${n(x + r + 3)} ${n(v + 7)} ${n(x + 4)} ${n(v + 9)} Q${n(x - r - 2)} ${n(v + 8)} ${n(x - r)} ${n(v + 2)}Z`;
    const id = i % 3 === 1 ? "#516f80" : i % 3 === 0 ? shadow : "#3d5d70";
    canopy += solid(d, id);
    canopy += stroke(
      `M${n(x - r * 0.72)} ${n(v - r * 0.45)}q${n(r * 0.55)} -5 ${n(r * 0.91)} -3`,
      "#9eb8be",
      0.85,
      "none",
      'stroke-dasharray="1 2"',
    );
  }
  return canopy;
}
const shrub = (x, y, k) =>
  group(n(x), n(y), n(k), `<use href="#cluster${Math.floor(random() * 4)}"/>`);
function palm(x, y, k) {
  let s = stroke("M2 0Q7-36-1-80L3-83Q9-37 6 0Z", mid, 1, shadow);
  s += stroke("M3 0Q10-31 1-81", light, 2, "none", 'stroke-dasharray="2 2"');
  for (const direction of [-1, 1]) {
    for (const [i, v] of [-13, 1, 17, 29, 40].entries()) {
      const length = 13 + Math.sin(i / 1.25) * 18,
        drop = -34 + i * 10;
      const path = `M0 0Q${n(length * 0.5)} ${drop} ${n(length)} ${v}`;
      s += `<g transform="translate(1 -80) scale(${direction} 1)">${stroke(path, light, 1.1)}
   ${repeat(13, (j) => {
     const t = (j + 1) / 15,
       y = 2 * t * (1 - t) * drop + t * t * v;
     return stroke(
       `M${n(length * t)} ${n(y)}l${n(1 + 3 * t)} ${n(4 + Math.sin(t * 3.14) * 5)}`,
       j % 2 ? mid : light,
       0.85,
     );
   })}</g>`;
    }
  }
  return group(x, y, k, s);
}
function city(width) {
  let s = "";
  for (let x = 500; x < width; x += 19) {
    const h = 7 + Math.floor(random() * random() * 48);
    s += stroke(`M${x} 290v-${h}h20v${h}Z`, mid, 0.6, "url(#glass)");
  }
  return `<g opacity=".62">${s}</g>`;
}
function river(w) {
  const lines = repeat(Math.floor(w / 8), (i) =>
    stroke(
      `M${Math.floor(random() * w)} ${n(306 + random() * 40)}h${Math.floor(10 + random() * 70)}`,
      i % 2 ? mid : light,
      0.65,
    ),
  );
  return `<g opacity=".5">${lines}</g>`;
}
function scene(compact) {
  const w = compact ? 900 : 1800;
  const landmarks = compact
    ? group(507, 115, 0.26, hotel()) + group(661, 32, 0.531, tower())
    : group(1194, 99, 0.298, hotel()) + group(1402, 16, 0.565, tower());
  const sunX = compact ? 221 : 491;
  let s =
    defs +
    '<defs><g id="date-palm">' +
    palm(0, 0, 1) +
    "</g>" +
    repeat(4, (i) => '<g id="cluster' + i + '">' + shrubShape() + "</g>") +
    "</defs>";
  s += city(w);
  s += `<g opacity=".5">${stroke(`M320 231H${w}V237H320Z`, mid, 1, shadow)}
  ${repeat(compact ? 6 : 13, (i) => stroke(`M${320 + 99 * i} 236v44h7v-44ZM${300 + i * 100} 231v-19h3`, light, 0.9, mid))}</g>`;
  s += landmarks;
  const left = compact ? 207 : 389,
    k = compact ? 0.68 : 0.87;
  s += repeat(compact ? 2 : 3, (i) => span(left + i * 319 * k, 224, k));
  s += pyramid(-50, 267, 172, 174, true, true);
  if (!compact) {
    s += pyramid(80, 257, 165, 153, true, true) + pyramid(381, 271, 130, 98, true, true);
    s += pyramid(172, 275, 194, 164, true, true);
  }
  const a = compact ? 0.73 : 1;
  s += group(
    0,
    compact ? 78 : 0,
    a,
    pyramid(33, 276, 187, 217) +
      pyramid(251, 272, 155, 176) +
      gates(116, 286, 0.76) +
      gates(335, 283, 0.61) +
      gates(-21, 301, 1),
  );
  s += solid(
    compact ? "M0 284Q125 295 284 264L315 291V306H0Z" : "M0 288Q181 285 397 262L513 290V306H0Z",
    light,
  );
  s += solid(
    compact ? "M0 284Q135 297 288 264L317 295V306H0Z" : "M0 288Q181 285 397 262L513 290V306H0Z",
    "url(#grit)",
  );
  s += compact
    ? camel(137, 276, 0.55) + camel(188, 273, 0.56)
    : camel(178, 267, 0.74) + camel(249, 266, 0.69) + camel(309, 265, 0.7) + camel(377, 264, 0.64);
  const foliage = compact
    ? [
        [480, 302, 0.77],
        [511, 306, 0.59],
        [850, 304, 0.93],
        [880, 302, 0.64],
      ]
    : [
        [499, 301, 0.8],
        [521, 305, 0.6],
        [1140, 302, 0.59],
        [1170, 300, 0.95],
        [1442, 308, 0.7],
        [1650, 300, 0.98],
        [1689, 301, 0.75],
        [1760, 300, 1.3],
        [1795, 300, 1],
      ];
  s += foliage.map(([x, y, scale]) => group(x, y, scale, '<use href="#date-palm"/>')).join("");
  const bank = compact ? 478 : 1110;
  s += solid(`M${bank} 289H${w}V306H${bank - 20}Z`, shadow);
  for (let x = bank - 17; x < w; x += 24 + random() * 18)
    s += shrub(x, 285 + Math.sin(x / 29) * 6 + random() * 6, 1.05 + random() * 0.86);
  for (let x = bank - 13; x < w; x += 21 + random() * 18)
    s += shrub(x, 296 + Math.sin(x / 21) * 3, 0.75 + random() * 0.39);
  s += shrub(compact ? 268 : 444, 286, 1.7) + shrub(compact ? 297 : 507, 293, 1.26);
  s += stroke(`M0 305H${w}M0 309H${compact ? 290 : 507}M${bank} 308H${w}`, light, 1);
  s += solid(`M0 306H${w}V360H0Z`, night);
  s += river(w);
  s +=
    '<g opacity=".65">' +
    repeat(22, () =>
      stroke(
        `M${n(sunX - 92 + random() * 136)} ${n(310 + random() * 34)}h${n(6 + random() * 42)}`,
        "#dfc287",
        0.8,
      ),
    ) +
    "</g>";
  s +=
    '<g class="boat">' +
    group(compact ? 358 : 791, compact ? 291 : 286, compact ? 0.77 : 1, ferry()) +
    "</g>";
  s +=
    "<style>@media(prefers-reduced-motion:no-preference){.boat{animation:drift 4s ease-out both}@keyframes drift{from{transform:translate(-22px,1px)}50%{transform:translate(-8px,-1px)}to{transform:translate(0,0)}}}</style>";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 350" fill="none" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`;
}
for (const compact of [false, true]) {
  await writeFile("public/art/khartoum" + (compact ? "-compact" : "") + ".svg", scene(compact));
}

// The phone views are wide elevations. The centre of each scene stays legible
// even when the available height falls on short landscape displays.
const morning = `<style>
@media(prefers-reduced-motion:no-preference){
 .light{animation:morning 1.4s cubic-bezier(.22,.75,.18,1) both}
 .flock{animation:pass 2.9s cubic-bezier(.25,.75,.2,1) both}
 .sail{animation:cross 3.8s cubic-bezier(.28,.7,.18,1) both}
 @keyframes morning{from{transform:translateY(27px)}to{transform:translateY(0)}}
 @keyframes pass{from{transform:translate(-46px,8px)}to{transform:translate(0)}}
 @keyframes cross{from{transform:translate(-55px,0)}to{transform:translate(0)}}
}
</style>`;
function authView(drawing) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1000 430" fill="none" stroke-linejoin="round" stroke-linecap="round">${morning}${drawing}</svg>`;
}
function sun(x, y, r) {
  return `<g class="light"><circle cx="${x}" cy="${y}" r="${r}" fill="#ffc541"/><circle cx="${x}" cy="${y}" r="${r - 3}" stroke="#ffe192" stroke-width="2" opacity=".62"/></g>`;
}
function flight(sites) {
  return (
    '<g class="flock">' +
    sites
      .map(([x, y, k]) => group(x, y, k, stroke("M-13-3Q-4-4 0 3Q5-6 13-6", "#d5e3dc", 2.7)))
      .join("") +
    "</g>"
  );
}
async function gateView() {
  const original = await readFile("public/art/courtyard.svg", "utf8");
  const details = original.slice(original.indexOf("<defs>"), original.indexOf("</defs>") + 7);
  const elevation = original.slice(
    original.indexOf('<path d="M11 457'),
    original.indexOf('<path d="M240 76'),
  );
  const wings =
    '<use xlink:href="#wing" transform="translate(-124 257) scale(.77)"/><use xlink:href="#wing" transform="translate(638 257) scale(.77)"/>';
  const edgePalms =
    '<use xlink:href="#palm" transform="translate(-51 225) scale(.99)"/><use xlink:href="#palm" transform="translate(859 174) scale(-1.2 1.2)"/>';
  return authView(
    details +
      sun(608, 196, 159) +
      flight([
        [128, 121, 0.88],
        [176, 87, 1.12],
        [228, 112, 0.69],
        [297, 54, 0.88],
        [826, 83, 1.05],
        [798, 116, 0.62],
        [881, 55, 0.74],
      ]) +
      group(178, -4, 0.81, wings + elevation + edgePalms) +
      stroke("M0 367H1000M159 378H921M258 386H739", mid, 1),
  );
}
function riverView() {
  const shapes =
    '<defs><g id="palm">' +
    palm(0, 0, 1) +
    "</g>" +
    repeat(3, (i) => '<g id="bush' + i + '">' + shrubShape() + "</g>") +
    "</defs>";
  let panel = defs + shapes + sun(360, 208, 154);
  panel += flight([
    [101, 104, 1],
    [148, 67, 0.66],
    [176, 131, 0.73],
    [545, 93, 1.07],
    [600, 54, 0.83],
    [655, 77, 0.62],
    [905, 108, 1],
    [946, 86, 0.7],
  ]);
  panel += group(-480, 15, 1, city(1500));
  panel += group(391, 100, 0.321, hotel()) + group(592, 23, 0.6, tower());
  panel += repeat(3, (i) => span(-145 + i * 269, 251, 0.845));
  panel += solid("M0 319H1000V430H0Z", night);
  panel += stroke("M0 318H1000M25 325H430M572 325H952", "#90b6c3", 1.6);
  panel += group(0, 42, 1, river(1000)) + group(0, 22, 1, river(1000));
  panel += repeat(34, () =>
    stroke(
      `M${n(212 + random() * 186)} ${n(323 + random() * 69)}h${n(12 + random() * 60)}`,
      "#cfad62",
      1.35,
    ),
  );
  panel +=
    '<g class="sail">' +
    stroke("M317 371Q355 375 433 366L410 383H333Z", paper, 2, "#bd774c") +
    stroke("M389 204L372 375M335 222L403 193M331 370L388 205L420 365", light, 1.65) +
    stroke("M393 200Q296 279 330 347L378 366Z", paper, 2, "#eddbb6") +
    stroke("M390 217Q398 298 428 346L379 364Z", "#ffedbe", 1.6, "#daa268") +
    stroke("M345 343Q340 278 387 217M354 354Q351 308 374 256M281 385h150m-125 6h94", light, 1.2) +
    "</g>";
  panel += group(533, 322, 0.86, ferry());
  panel += solid(
    "M0 322 93 323 158 352 240 385H0Z M1000 311 865 321 798 351 713 383H1000Z",
    shadow,
  );
  panel += [
    [54, 347, 2.44],
    [130, 351, 1.24],
    [859, 343, 1.66],
    [946, 360, 2.53],
  ]
    .map(([x, y, k]) => group(x, y, k, '<use href="#palm"/>'))
    .join("");
  for (const center of [0, 920]) {
    panel += repeat(8, (i) =>
      group(
        center + i * 31 - 44,
        n(346 + random() * 24),
        1.3,
        '<use href="#bush' + (i % 3) + '"/>',
      ),
    );
  }
  return authView(panel);
}
await writeFile("public/art/entrance.svg", await gateView());
await writeFile("public/art/riverfront.svg", riverView());
