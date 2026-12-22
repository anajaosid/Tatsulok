// Pixel-art dialogue portraits — a front view that mirrors exactly what
// CharacterModel.paintFace draws on the 3D head (same palette, same feature
// layout: white-sclera eyes, flat stepped brows, smudge nose, pixel mouth),
// plus the accessories from buildAccessories. No image assets.

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 255) * f);
  const g = clamp(((n >> 8) & 255) * f);
  const b = clamp((n & 255) * f);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
function alpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
const DARK = '#1c120e';

/** @param {object} look entry from LOOKS (or null for narration) */
export function faceSVG(look) {
  if (!look) return '<svg viewBox="0 0 64 64"><text x="32" y="42" text-anchor="middle" font-size="26" fill="#e8dfc8">▲</text></svg>';

  const skin = look.skin;
  const skinDark = shade(skin, 0.78);
  const hair = look.hairColor || '#1d1612';
  const hairLite = shade(hair, 1.8);
  const hairStyle = look.hair || 'short';
  const acc = new Set(look.acc || []);
  const accCol = look.accColor || '#c0392b';

  // head box: portrait coords mapped from the model's 64×32 face canvas
  const HX = 14, HY = 10, HW = 36, HH = 42;
  const fx = (cx) => +((HX + (cx - 6) * 1.8).toFixed(1));
  const fy = (cy) => +((HY + (cy - 8) * 1.9).toFixed(1));
  const fw = (w) => +(w * 1.8).toFixed(1);
  const fh = (h) => +(h * 1.9).toFixed(1);

  const p = [];

  /* ------------------------------ clothing ------------------------------ */
  const top = look.top || '#5a6f8f';
  const coat = look.coat || top;
  const topType = look.topType || 'tee';
  const layered = topType === 'suit' || topType === 'blazer' || topType === 'jacket' || topType === 'labcoat' || topType === 'barong';
  if (layered) {
    p.push(`<path d="M6 64 Q9 54 24 51 L40 51 Q55 54 58 64 Z" fill="${coat}"/>`);
    p.push(`<path d="M26 51 L32 60 L38 51 L32 49 Z" fill="${look.shirt || '#f1efe8'}"/>`);
    if (look.tie) p.push(`<path d="M32 52 L29.5 57 L32 64 L34.5 57 Z" fill="${look.tie}"/>`);
    // lapels
    p.push(`<path d="M25 51 L21 64 L26 64 L28 53 Z" fill="${shade(coat, 0.78)}"/>`);
    p.push(`<path d="M39 51 L43 64 L38 64 L36 53 Z" fill="${shade(coat, 0.78)}"/>`);
    if (topType === 'labcoat') p.push(`<path d="M24 51 L20 64 M40 51 L44 64" stroke="${shade(coat, 0.85)}" stroke-width="1.5" fill="none"/>`);
    if (topType === 'barong') p.push(`<path d="M32 52 v12" stroke="${shade(top, 0.8)}" stroke-width="1.2"/><path d="M28 54 v8 M36 54 v8" stroke="${shade(top, 0.8)}" stroke-width="1"/>`);
  } else {
    p.push(`<path d="M6 64 Q9 54 25 51 L39 51 Q55 54 58 64 Z" fill="${top}"/>`);
    if (topType === 'polo' || topType === 'uniform' || topType === 'blouse') {
      const col = look.collar || shade(top, 1.25);
      p.push(`<path d="M26 51 L32 59 L38 51" fill="none" stroke="${col}" stroke-width="3"/>`);
      p.push(`<rect x="31" y="56" width="2" height="2" fill="${shade(top, 0.55)}"/><rect x="31" y="61" width="2" height="2" fill="${shade(top, 0.55)}"/>`);
    } else if (topType === 'tee') {
      p.push(`<path d="M26 51 Q32 55 38 51" fill="none" stroke="${shade(top, 0.7)}" stroke-width="3"/>`);
    } else if (topType === 'jersey') {
      p.push(`<path d="M22 51 L18 64 M42 51 L46 64" stroke="${look.accent || '#ffffff'}" stroke-width="4"/>`);
      p.push(`<rect x="28" y="54" width="8" height="6" fill="${look.accent || '#ffffff'}"/>`);
    }
    if (look.stripes) p.push(`<rect x="6" y="56" width="52" height="3" fill="${look.stripes}"/><rect x="6" y="61" width="52" height="3" fill="${look.stripes}"/>`);
    if (topType === 'duster' && look.pattern) p.push(`<circle cx="21" cy="57" r="1.7" fill="${look.pattern}"/><circle cx="43" cy="60" r="1.7" fill="${look.pattern}"/><circle cx="32" cy="62.5" r="1.7" fill="${look.pattern}"/>`);
  }
  if (look.apronColor && acc.has('apron')) p.push(`<path d="M24 53 L40 53 L44 64 L20 64 Z" fill="${look.apronColor}"/><rect x="35" y="58" width="6" height="4" fill="${shade(look.apronColor, 0.7)}"/>`);
  if (look.lanyard) p.push(`<path d="M27 51 L32 60 M37 51 L32 60" stroke="${look.lanyard}" stroke-width="2" fill="none"/><rect x="30" y="59" width="5" height="6" rx="1" fill="#f4f1e8"/>`);
  if (acc.has('backpack')) {
    const bag = look.bagColor || '#6a5a3c';
    p.push(`<rect x="21" y="52" width="5" height="12" rx="2" fill="${shade(bag, 0.6)}"/><rect x="38" y="52" width="5" height="12" rx="2" fill="${shade(bag, 0.6)}"/>`);
  }
  if (acc.has('towel')) {
    p.push(`<path d="M41 51 L47 51 L50 64 L43 64 Z" fill="#e9e6de"/><rect x="44" y="60" width="6" height="2.5" fill="#4a7fc0"/>`);
  }
  if (look.badge) p.push(`<path d="M43 55 l4 1.5 v4 l-2 2 l-2 -2 Z" fill="#f1d26a"/>`);

  /* -------------------------------- neck -------------------------------- */
  p.push(`<rect x="27" y="46" width="10" height="8" fill="${skinDark}"/>`);

  /* --------------------------- hair behind head -------------------------- */
  if (hairStyle === 'long' || hairStyle === 'bob' || hairStyle === 'ponytail') {
    p.push(`<path d="M${HX - 3} ${HY + 6} Q${HX - 5} ${HY + 30} ${HX - 1} ${HY + HH + 4} L${HX + 7} ${HY + HH + 2} Q${HX + 4} ${HY + 26} ${HX + 5} ${HY + 10} Z" fill="${hair}"/>`);
    p.push(`<path d="M${HX + HW + 3} ${HY + 6} Q${HX + HW + 5} ${HY + 30} ${HX + HW + 1} ${HY + HH + 4} L${HX + HW - 7} ${HY + HH + 2} Q${HX + HW - 4} ${HY + 26} ${HX + HW - 5} ${HY + 10} Z" fill="${hair}"/>`);
  }
  if (hairStyle === 'ponytail') {
    p.push(`<ellipse cx="${HX + HW + 4}" cy="${HY + 16}" rx="5" ry="9" fill="${hair}"/>`);
    p.push(`<rect x="${HX + HW}" y="${HY + 6}" width="6" height="4" fill="${look.tieColor || '#c0392b'}"/>`);
  }
  if (hairStyle === 'bun') p.push(`<circle cx="32" cy="${HY - 4}" r="7" fill="${hair}"/>`);

  /* -------------------------------- ears -------------------------------- */
  p.push(`<rect x="${HX - 4}" y="${HY + 18}" width="5" height="9" rx="2" fill="${skin}"/><rect x="${HX + HW - 1}" y="${HY + 18}" width="5" height="9" rx="2" fill="${skin}"/>`);
  if (acc.has('earrings')) p.push(`<circle cx="${HX - 1.5}" cy="${HY + 27}" r="2" fill="#f1d26a"/><circle cx="${HX + HW + 1.5}" cy="${HY + 27}" r="2" fill="#f1d26a"/>`);

  /* -------------------------------- face -------------------------------- */
  p.push(`<rect x="${HX}" y="${HY}" width="${HW}" height="${HH}" rx="5" fill="${skin}"/>`);
  p.push(`<path d="M${HX + HW - 6} ${HY + 3} Q${HX + HW} ${HY + HH / 2} ${HX + HW - 5} ${HY + HH - 4} L${HX + HW} ${HY + HH - 4} L${HX + HW} ${HY} Z" fill="${skinDark}" opacity="0.3"/>`);
  p.push(`<rect x="${HX + 2}" y="${HY + HH - 5}" width="${HW - 4}" height="5" fill="rgba(60,20,10,0.16)"/>`);

  /* ------------------------------- hair top ------------------------------ */
  const bandH = hairStyle === 'buzz' ? fh(6) : fh(8);
  if (hairStyle !== 'bald') {
    p.push(`<path d="M${HX - 2} ${HY + bandH} Q${HX - 1} ${HY - 3} 32 ${HY - 3} Q${HX + HW + 1} ${HY - 3} ${HX + HW + 2} ${HY + bandH} L${HX + HW - 3} ${HY + bandH - 2} Q32 ${HY + 4} ${HX + 3} ${HY + bandH - 2} Z" fill="${hair}"/>`);
    // sideburn strips (paintFace fillRect 5,9 / 25,9)
    p.push(`<rect x="${HX + 1}" y="${HY + bandH - 2}" width="4" height="${fh(6)}" fill="${hair}"/><rect x="${HX + HW - 5}" y="${HY + bandH - 2}" width="4" height="${fh(6)}" fill="${hair}"/>`);
    if (hairStyle === 'messy') for (let x = HX + 4; x < HX + HW - 4; x += 5) p.push(`<rect x="${x}" y="${HY + bandH - 3}" width="3" height="${3 + (x % 2)}" fill="${hair}"/>`);
    if (hairStyle === 'sidepart') p.push(`<rect x="${HX + 5}" y="${HY + bandH - 3}" width="18" height="3" fill="${hair}"/><rect x="${HX + 22}" y="${HY + bandH - 1}" width="10" height="2" fill="${hair}"/>`);
    if (hairStyle === 'long' || hairStyle === 'bob' || hairStyle === 'ponytail' || hairStyle === 'bun') {
      p.push(`<rect x="${HX + 6}" y="${HY + bandH - 3}" width="7" height="2.4" fill="${hair}"/><rect x="${HX + HW - 13}" y="${HY + bandH - 3}" width="7" height="2.4" fill="${hair}"/>`);
    }
    // highlight speckles (shade hc 1.8)
    for (let x = HX + 3; x < HX + HW - 3; x += 7) p.push(`<rect x="${x + (x % 3)}" y="${HY + 2 + (x % 2)}" width="3" height="1.6" fill="${hairLite}"/>`);
  } else if (look.tufts) {
    p.push(`<rect x="${HX + HW - 9}" y="${HY + 14}" width="9" height="6" fill="${look.tufts}"/><rect x="${HX - 1}" y="${HY + 13}" width="4" height="6" fill="${look.tufts}"/><rect x="${HX + 15}" y="${HY + 13}" width="4" height="6" fill="${look.tufts}"/>`);
  }

  /* ---------------------------- head gear ------------------------------- */
  if (acc.has('hardhat')) {
    p.push(`<path d="M${HX - 3} ${HY + 9} Q${HX - 2} ${HY - 6} 32 ${HY - 6} Q${HX + HW + 2} ${HY - 6} ${HX + HW + 3} ${HY + 9} Z" fill="#e8b923"/>`);
    p.push(`<rect x="${HX - 5}" y="${HY + 7}" width="${HW + 10}" height="4" rx="1.5" fill="#d4a514"/>`);
  } else if (acc.has('salakot')) {
    p.push(`<path d="M${HX - 8} ${HY + 8} Q32 ${HY - 12} ${HX + HW + 8} ${HY + 8} Z" fill="#b89a62"/><rect x="30" y="${HY - 12}" width="4" height="5" fill="#6d5436"/>`);
    p.push(`<path d="M${HX - 8} ${HY + 8} L${HX + HW + 8} ${HY + 8}" stroke="#9a7f4e" stroke-width="2"/>`);
  } else if (acc.has('cap')) {
    p.push(`<path d="M${HX - 2} ${HY + 9} Q${HX - 1} ${HY - 5} 32 ${HY - 5} Q${HX + HW + 1} ${HY - 5} ${HX + HW + 2} ${HY + 9} Z" fill="${accCol}"/>`);
    p.push(`<rect x="${HX - 6}" y="${HY + 7}" width="${HW + 8}" height="4" rx="1.5" fill="${shade(accCol, 0.75)}"/>`);
  } else if (acc.has('bandana')) {
    p.push(`<path d="M${HX - 1} ${HY + 8} L${HX + HW + 1} ${HY + 8} L${HX + HW} ${HY + 14} L${HX} ${HY + 14} Z" fill="${accCol}"/>`);
    p.push(`<path d="M${HX + HW - 2} ${HY + 9} l6 -3 l1 5 l-5 2 Z" fill="${accCol}"/>`);
  } else if (acc.has('headband')) {
    p.push(`<rect x="${HX - 1}" y="${HY + 5}" width="${HW + 2}" height="4.5" fill="${accCol}"/>`);
  }

  /* --------------------------- age / tired ------------------------------ */
  if (look.age === 'old') {
    p.push(`<rect x="${fx(12)}" y="${fy(11)}" width="${fw(8)}" height="1.6" fill="${skinDark}"/>`);
    p.push(`<rect x="${fx(9)}" y="${fy(21)}" width="1.6" height="${fh(2)}" fill="${skinDark}"/><rect x="${fx(22)}" y="${fy(21)}" width="1.6" height="${fh(2)}" fill="${skinDark}"/>`);
  }
  if (look.age === 'old' || look.tired) p.push(`<rect x="${fx(10)}" y="${fy(19)}" width="${fw(3)}" height="1.8" fill="${alpha('#3c1e28', 0.4)}"/><rect x="${fx(19)}" y="${fy(19)}" width="${fw(3)}" height="1.8" fill="${alpha('#3c1e28', 0.4)}"/>`);
  if (look.age === 'child' || look.blush) p.push(`<rect x="${fx(8)}" y="${fy(19)}" width="${fw(3)}" height="${fh(2)}" fill="${alpha('#dc5050', 0.35)}"/><rect x="${fx(21)}" y="${fy(19)}" width="${fw(3)}" height="${fh(2)}" fill="${alpha('#dc5050', 0.35)}"/>`);

  /* -------------------------------- brows ------------------------------- */
  const browCol = hairStyle === 'bund' ? '#7a756c' : hairStyle === 'bald' ? '#7a756c' : shade(hair, 1.2);
  const by = fy(14);
  if (look.mood === 'worried') {
    p.push(`<rect x="${fx(10)}" y="${by + 2}" width="${fw(2)}" height="2" fill="${browCol}"/><rect x="${fx(12)}" y="${by}" width="${fw(2)}" height="2" fill="${browCol}"/><rect x="${fx(18)}" y="${by}" width="${fw(2)}" height="2" fill="${browCol}"/><rect x="${fx(20)}" y="${by + 2}" width="${fw(2)}" height="2" fill="${browCol}"/>`);
  } else if (look.mood === 'stern') {
    p.push(`<rect x="${fx(10)}" y="${by}" width="${fw(2)}" height="2" fill="${browCol}"/><rect x="${fx(12)}" y="${by + 2}" width="${fw(2)}" height="2" fill="${browCol}"/><rect x="${fx(18)}" y="${by + 2}" width="${fw(2)}" height="2" fill="${browCol}"/><rect x="${fx(20)}" y="${by}" width="${fw(2)}" height="2" fill="${browCol}"/>`);
  } else {
    p.push(`<rect x="${fx(10)}" y="${by + 1}" width="${fw(4)}" height="2" fill="${browCol}"/><rect x="${fx(18)}" y="${by + 1}" width="${fw(4)}" height="2" fill="${browCol}"/>`);
  }

  /* -------------------------------- eyes -------------------------------- */
  const ey = fy(16);
  const sclera = look.uncanny ? '#ffffff' : '#efe6da';
  p.push(`<rect x="${fx(10)}" y="${ey}" width="${fw(3)}" height="${fh(2)}" fill="${sclera}"/><rect x="${fx(19)}" y="${ey}" width="${fw(3)}" height="${fh(2)}" fill="${sclera}"/>`);
  const pupil = look.uncanny ? '#2a5a8a' : DARK;
  p.push(`<rect x="${fx(12)}" y="${ey}" width="${fw(1)}" height="${fh(2)}" fill="${pupil}"/><rect x="${fx(19)}" y="${ey}" width="${fw(1)}" height="${fh(2)}" fill="${pupil}"/>`);
  p.push(`<rect x="${fx(11)}" y="${ey}" width="${fw(1)}" height="${fh(1)}" fill="${pupil}"/><rect x="${fx(20)}" y="${ey}" width="${fw(1)}" height="${fh(1)}" fill="${pupil}"/>`);

  /* -------------------------------- nose -------------------------------- */
  p.push(`<rect x="${fx(16)}" y="${fy(19)}" width="2" height="${fh(2)}" fill="${alpha('#461e14', 0.3)}"/><rect x="${fx(15)}" y="${fy(20)}" width="2" height="${fh(1)}" fill="${alpha('#461e14', 0.3)}"/>`);

  /* ------------------------- mouth / mask / beard ------------------------ */
  const lip = look.lips || shade(skin, 0.55);
  if (look.mask) {
    p.push(`<path d="M${fx(7)} ${fy(20)} L${fx(25)} ${fy(20)} L${fx(24)} ${fy(28)} Q32 ${fy(30)} ${fx(8)} ${fy(28)} Z" fill="${look.mask}"/>`);
    p.push(`<rect x="${HX}" y="${fy(20)}" width="${fx(7) - HX}" height="1.6" fill="${look.mask}"/><rect x="${fx(25)}" y="${fy(20)}" width="${HX + HW - fx(25)}" height="1.6" fill="${look.mask}"/>`);
    p.push(`<rect x="${fx(7)}" y="${fy(20)}" width="${fw(18)}" height="1.6" fill="${shade(look.mask, 0.75)}"/>`);
  } else if (look.uncanny) {
    p.push(`<rect x="${fx(11)}" y="${fy(22)}" width="${fw(10)}" height="${fh(1)}" fill="#7a1f2a"/><rect x="${fx(10)}" y="${fy(21)}" width="1.8" height="1.8" fill="#7a1f2a"/><rect x="${fx(20)}" y="${fy(21)}" width="1.8" height="1.8" fill="#7a1f2a"/>`);
    p.push(`<rect x="${fx(12)}" y="${fy(23)}" width="${fw(8)}" height="${fh(1)}" fill="#ffffff"/><rect x="${fx(13)}" y="${fy(24)}" width="${fw(6)}" height="${fh(1)}" fill="#7a1f2a"/>`);
  } else {
    p.push(`<rect x="${fx(14)}" y="${fy(23)}" width="${fw(4)}" height="${fh(1)}" fill="${lip}"/>`);
    if (look.mood === 'smile') p.push(`<rect x="${fx(13)}" y="${fy(22)}" width="1.8" height="1.8" fill="${lip}"/><rect x="${fx(18)}" y="${fy(22)}" width="1.8" height="1.8" fill="${lip}"/>`);
    if (look.mood === 'worried' || look.mood === 'sad') p.push(`<rect x="${fx(13)}" y="${fy(24)}" width="1.8" height="1.8" fill="${lip}"/><rect x="${fx(18)}" y="${fy(24)}" width="1.8" height="1.8" fill="${lip}"/>`);
  }
  if (look.mustache) {
    p.push(`<rect x="${fx(12)}" y="${fy(21)}" width="${fw(8)}" height="${fh(1)}" fill="${look.mustache}"/><rect x="${fx(12)}" y="${fy(22)}" width="${fw(2)}" height="${fh(1)}" fill="${look.mustache}"/><rect x="${fx(18)}" y="${fy(22)}" width="${fw(2)}" height="${fh(1)}" fill="${look.mustache}"/>`);
  }
  if (look.beard) {
    p.push(`<rect x="${fx(9)}" y="${fy(24)}" width="${fw(14)}" height="${fh(5)}" fill="${look.beard}"/><rect x="${fx(11)}" y="${fy(29)}" width="${fw(10)}" height="${fh(1)}" fill="${look.beard}"/>`);
    // cut out the mouth so the face still reads
    if (!look.mask && !look.uncanny) p.push(`<rect x="${fx(14)}" y="${fy(23)}" width="${fw(4)}" height="${fh(1)}" fill="${lip}"/>`);
  }

  /* ------------------------------ glasses ------------------------------- */
  if (look.glasses) {
    p.push(`<rect x="${fx(9.5)}" y="${fy(14.5)}" width="${fw(5)}" height="${fh(4)}" fill="none" stroke="${look.glasses}" stroke-width="1.8"/>`);
    p.push(`<rect x="${fx(17.5)}" y="${fy(14.5)}" width="${fw(5)}" height="${fh(4)}" fill="none" stroke="${look.glasses}" stroke-width="1.8"/>`);
    p.push(`<rect x="${fx(15)}" y="${fy(15)}" width="${fw(2)}" height="1.8" fill="${look.glasses}"/>`);
    p.push(`<rect x="${HX}" y="${fy(15)}" width="${fx(9.5) - HX}" height="1.8" fill="${look.glasses}"/><rect x="${fx(22.5)}" y="${fy(15)}" width="${HX + HW - fx(22.5)}" height="1.8" fill="${look.glasses}"/>`);
  }

  /* ----------------------------- necklace ------------------------------- */
  if (acc.has('necklace')) {
    for (let i = -3; i <= 3; i++) p.push(`<circle cx="${32 + i * 3.4}" cy="${52.5 + (9 - i * i) * 0.28}" r="1.5" fill="#f1d26a"/>`);
  }

  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">${p.join('')}</svg>`;
}
