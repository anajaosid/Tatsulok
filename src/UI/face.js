// Pixel-art dialogue portraits: an inline SVG face built from a character's
// LOOKS entry (hair style, glasses, mustache, mood, age …). No image assets.

function shade(hex, amt) {
  // amt > 0 lightens, < 0 darkens
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 255) + amt);
  const g = clamp(((n >> 8) & 255) + amt);
  const b = clamp((n & 255) + amt);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

/** @param {object} look entry from LOOKS (or null for narration) */
export function faceSVG(look) {
  if (!look) return '<svg viewBox="0 0 64 64"><text x="32" y="42" text-anchor="middle" font-size="26" fill="#e8dfc8">▲</text></svg>';
  const skin = look.skin;
  const skinDark = shade(skin, -26);
  const skinLight = shade(skin, 18);
  const hair = look.hairColor || '#1b1411';
  const child = look.age === 'child';
  const old = look.age === 'old';
  const mood = look.mood || 'neutral';
  const acc = look.acc || [];
  const hasCap = acc.includes('cap') && !acc.includes('salakot');
  const capColor = look.accColor || '#2b3550';
  const bandana = acc.includes('bandana') || acc.includes('headband');
  const bandColor = look.accColor || '#d2694c';

  // head geometry — children get a bigger head, elders a narrower one
  const hx = 32;
  const hw = child ? 17 : old ? 14.5 : 15.5;
  const hy = child ? 30 : 29;
  const hh = child ? 17 : 16;
  const top = hy - hh;
  const jaw = hy + hh;

  const parts = [];

  // ---- shoulders / clothing ----
  const shirt = look.coat || look.top || '#556';
  if (look.topType === 'suit' || look.topType === 'blazer' || look.topType === 'jacket' || look.topType === 'barong') {
    parts.push(`<path d="M8 64 Q10 50 24 46 L32 52 L40 46 Q54 50 56 64 Z" fill="${shirt}"/>`);
    parts.push(`<path d="M24 46 L32 58 L40 46 L32 44 Z" fill="${look.shirt || '#fff'}"/>`);
    if (look.tie) parts.push(`<path d="M32 47 L29 54 L32 62 L35 54 Z" fill="${look.tie}"/>`);
    if (look.coat) parts.push(`<path d="M24 46 L20 64 L8 64 Q10 50 24 46 Z" fill="${look.coat}"/><path d="M40 46 Q54 50 56 64 L44 64 L40 46 Z" fill="${look.coat}"/>`);
  } else {
    parts.push(`<path d="M6 64 Q8 51 26 47 L38 47 Q56 51 58 64 Z" fill="${shirt}"/>`);
    if (look.collar) parts.push(`<path d="M24 47 L32 55 L40 47" fill="none" stroke="${look.collar}" stroke-width="3"/>`);
    if (look.stripes) parts.push(`<rect x="6" y="56" width="52" height="3" fill="${look.stripes}"/><rect x="6" y="61" width="52" height="3" fill="${look.stripes}"/>`);
    if (look.pattern && look.topType === 'duster') parts.push(`<circle cx="20" cy="56" r="1.6" fill="${look.pattern}"/><circle cx="44" cy="59" r="1.6" fill="${look.pattern}"/><circle cx="32" cy="62" r="1.6" fill="${look.pattern}"/>`);
    if (look.apronColor && acc.includes('apron')) parts.push(`<path d="M22 50 L42 50 L46 64 L18 64 Z" fill="${look.apronColor}"/>`);
  }

  // ---- neck ----
  parts.push(`<rect x="${hx - 5}" y="${jaw - 4}" width="10" height="9" fill="${skinDark}"/>`);

  // ---- long hair behind the head ----
  if (look.hair === 'long' || look.hair === 'ponytail') {
    parts.push(`<path d="M${hx - hw - 2} ${top + 6} Q${hx - hw - 4} ${hy + 14} ${hx - hw + 1} ${jaw + 8} L${hx - hw + 6} ${jaw + 6} Q${hx - hw + 3} ${hy} ${hx - hw + 3} ${top + 8} Z" fill="${hair}"/>`);
    parts.push(`<path d="M${hx + hw - 1} ${top + 6} Q${hx + hw + 2} ${hy + 12} ${hx + hw - 1} ${jaw + 6} L${hx + hw - 6} ${jaw + 5} Q${hx + hw - 3} ${hy} ${hx + hw - 3} ${top + 8} Z" fill="${hair}"/>`);
    if (look.hair === 'ponytail') {
      parts.push(`<ellipse cx="${hx + hw + 2}" cy="${hy - 2}" rx="4" ry="7" fill="${hair}"/>`);
      if (look.tieColor) parts.push(`<rect x="${hx + hw - 1}" y="${hy - 5}" width="5" height="4" fill="${look.tieColor}"/>`);
    }
  }

  // ---- ears ----
  parts.push(`<circle cx="${hx - hw}" cy="${hy + 1}" r="3.4" fill="${skin}"/><circle cx="${hx + hw}" cy="${hy + 1}" r="3.4" fill="${skin}"/>`);

  // ---- face ----
  parts.push(`<rect x="${hx - hw}" y="${top}" width="${hw * 2}" height="${hh * 2}" rx="${child ? 7 : 5}" fill="${skin}"/>`);
  // soft shadow on one side
  parts.push(`<path d="M${hx + hw - 5} ${top + 2} Q${hx + hw} ${hy} ${hx + hw - 4} ${jaw - 2} L${hx + hw} ${jaw - 2} L${hx + hw} ${top} Z" fill="${skinDark}" opacity="0.35"/>`);
  if (child) parts.push(`<circle cx="${hx - hw + 5}" cy="${hy + 5}" r="3" fill="#e77b7b" opacity="0.4"/><circle cx="${hx + hw - 5}" cy="${hy + 5}" r="3" fill="#e77b7b" opacity="0.4"/>`);

  // ---- hair styles (top) ----
  const hairPath = (d) => `<path d="${d}" fill="${hair}"/>`;
  switch (look.hair) {
    case 'messy':
      parts.push(hairPath(`M${hx - hw - 1} ${top + 9} L${hx - hw + 1} ${top + 2} L${hx - 8} ${top + 5} L${hx - 4} ${top - 3} L${hx + 1} ${top + 4} L${hx + 6} ${top - 4} L${hx + 9} ${top + 5} L${hx + hw - 2} ${top + 1} L${hx + hw + 1} ${top + 10} Q${hx} ${top - 4} ${hx - hw - 1} ${top + 9} Z`));
      break;
    case 'bun':
      parts.push(`<circle cx="${hx}" cy="${top - 4}" r="6" fill="${hair}"/>`);
      parts.push(hairPath(`M${hx - hw - 1} ${top + 11} Q${hx - hw + 2} ${top - 2} ${hx} ${top - 3} Q${hx + hw - 2} ${top - 2} ${hx + hw + 1} ${top + 11} L${hx + hw - 3} ${top + 9} Q${hx} ${top + 2} ${hx - hw + 3} ${top + 9} Z`));
      break;
    case 'ponytail':
      parts.push(hairPath(`M${hx - hw - 1} ${top + 11} Q${hx - hw + 2} ${top - 2} ${hx} ${top - 3} Q${hx + hw - 2} ${top - 2} ${hx + hw + 1} ${top + 11} L${hx + hw - 3} ${top + 9} Q${hx} ${top + 3} ${hx - hw + 3} ${top + 9} Z`));
      break;
    case 'bob':
      parts.push(hairPath(`M${hx - hw - 2} ${hy + 4} L${hx - hw - 2} ${top + 8} Q${hx - hw + 1} ${top - 3} ${hx} ${top - 3} Q${hx + hw - 1} ${top - 3} ${hx + hw + 2} ${top + 8} L${hx + hw + 2} ${hy + 4} L${hx + hw - 2} ${hy + 3} L${hx + hw - 2} ${top + 10} Q${hx} ${top + 4} ${hx - hw + 2} ${top + 10} L${hx - hw + 2} ${hy + 3} Z`));
      break;
    case 'sidepart':
      parts.push(hairPath(`M${hx - hw - 1} ${top + 10} Q${hx - hw + 1} ${top - 3} ${hx + 2} ${top - 3} Q${hx + hw + 2} ${top - 1} ${hx + hw + 1} ${top + 12} L${hx + hw - 3} ${top + 9} Q${hx + 4} ${top + 4} ${hx - hw + 3} ${top + 10} Z`));
      parts.push(`<path d="M${hx - 5} ${top - 2} Q${hx + 3} ${top + 2} ${hx + 9} ${top + 8}" stroke="${shade(hair, 30)}" stroke-width="1.6" fill="none"/>`);
      break;
    case 'slick':
      parts.push(hairPath(`M${hx - hw - 1} ${top + 9} Q${hx - hw + 2} ${top - 4} ${hx + 4} ${top - 3} Q${hx + hw + 3} ${top + 1} ${hx + hw + 1} ${top + 9} L${hx + hw - 3} ${top + 8} Q${hx + 6} ${top + 3} ${hx - hw + 3} ${top + 9} Z`));
      parts.push(`<path d="M${hx - 6} ${top - 1} Q${hx + 4} ${top + 1} ${hx + 12} ${top + 6}" stroke="${shade(hair, 36)}" stroke-width="1.4" fill="none"/>`);
      break;
    case 'buzz':
      parts.push(hairPath(`M${hx - hw} ${top + 7} Q${hx - hw + 2} ${top - 3} ${hx} ${top - 3} Q${hx + hw - 2} ${top - 3} ${hx + hw} ${top + 7} L${hx + hw - 3} ${top + 6} Q${hx} ${top + 1} ${hx - hw + 3} ${top + 6} Z`));
      break;
    case 'bald':
      if (look.tufts) {
        parts.push(`<circle cx="${hx - hw + 1}" cy="${top + 9}" r="4" fill="${look.tufts}"/><circle cx="${hx + hw - 1}" cy="${top + 9}" r="4" fill="${look.tufts}"/>`);
      }
      break;
    default: // short
      parts.push(hairPath(`M${hx - hw - 1} ${top + 10} Q${hx - hw + 1} ${top - 3} ${hx} ${top - 3} Q${hx + hw - 1} ${top - 3} ${hx + hw + 1} ${top + 10} L${hx + hw - 3} ${top + 8} Q${hx} ${top + 3} ${hx - hw + 3} ${top + 8} Z`));
  }

  // ---- forehead band / cap ----
  if (bandana && !hasCap) parts.push(`<path d="M${hx - hw} ${top + 8} L${hx + hw} ${top + 8} L${hx + hw} ${top + 13} L${hx - hw} ${top + 13} Z" fill="${bandColor}"/>`);
  if (hasCap) {
    parts.push(`<path d="M${hx - hw - 1} ${top + 9} Q${hx - hw + 1} ${top - 5} ${hx} ${top - 5} Q${hx + hw - 1} ${top - 5} ${hx + hw + 1} ${top + 9} Z" fill="${capColor}"/>`);
    parts.push(`<rect x="${hx - hw - 5}" y="${top + 7}" width="${hw * 2 + 4}" height="4" rx="1.5" fill="${shade(capColor, -18)}"/>`);
  }

  // ---- age lines ----
  if (old) {
    parts.push(`<path d="M${hx - 7} ${top + 8} l6 0" stroke="${skinDark}" stroke-width="1.2"/><path d="M${hx + 1} ${top + 8} l6 0" stroke="${skinDark}" stroke-width="1.2"/>`);
    parts.push(`<path d="M${hx - hw + 3} ${hy + 4} q2 3 0 6" stroke="${skinDark}" stroke-width="1.1" fill="none"/><path d="M${hx + hw - 3} ${hy + 4} q-2 3 0 6" stroke="${skinDark}" stroke-width="1.1" fill="none"/>`);
  } else if (look.age === 'mid' || look.tired) {
    parts.push(`<path d="M${hx - 8} ${top + 9} q4 1.5 8 0" stroke="${skinDark}" stroke-width="1.1" fill="none" opacity="0.8"/>`);
  }

  // ---- brows ----
  const browY = hy - 6;
  const browColor = hair;
  let browTilt = 0;
  if (mood === 'stern') browTilt = 3;
  if (mood === 'worried' || mood === 'sad') browTilt = -3;
  parts.push(`<path d="M${hx - 9} ${browY + (mood === 'stern' ? -browTilt : browTilt) * 0.2} l7 ${mood === 'worried' || mood === 'sad' ? 2 : mood === 'stern' ? -1.5 : 0}" stroke="${browColor}" stroke-width="2.2" stroke-linecap="round"/>`);
  parts.push(`<path d="M${hx + 2} ${browY} l7 ${mood === 'worried' || mood === 'sad' ? -2 : mood === 'stern' ? 1.5 : 0} " stroke="${browColor}" stroke-width="2.2" stroke-linecap="round"/>`);

  // ---- eyes ----
  const eyeY = hy + 1;
  const eyeR = child ? 2.6 : 2.2;
  const eyeColor = '#17130f';
  if (mood === 'smile') {
    parts.push(`<path d="M${hx - 8} ${eyeY + 1} q3 -4 6 0" stroke="${eyeColor}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
    parts.push(`<path d="M${hx + 2} ${eyeY + 1} q3 -4 6 0" stroke="${eyeColor}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
  } else {
    parts.push(`<circle cx="${hx - 5}" cy="${eyeY}" r="${eyeR}" fill="${eyeColor}"/><circle cx="${hx + 5}" cy="${eyeY}" r="${eyeR}" fill="${eyeColor}"/>`);
    parts.push(`<circle cx="${hx - 4.2}" cy="${eyeY - 0.7}" r="0.8" fill="#fff"/><circle cx="${hx + 5.8}" cy="${eyeY - 0.7}" r="0.8" fill="#fff"/>`);
  }
  if (look.tired) parts.push(`<path d="M${hx - 8} ${eyeY + 4} q3 2 6 0" stroke="${skinDark}" stroke-width="1.3" fill="none"/><path d="M${hx + 2} ${eyeY + 4} q3 2 6 0" stroke="${skinDark}" stroke-width="1.3" fill="none"/>`);

  // ---- glasses ----
  if (look.glasses) {
    parts.push(`<rect x="${hx - 10}" y="${eyeY - 4}" width="8.5" height="8" rx="2" fill="none" stroke="${look.glasses}" stroke-width="1.8"/>`);
    parts.push(`<rect x="${hx + 1.5}" y="${eyeY - 4}" width="8.5" height="8" rx="2" fill="none" stroke="${look.glasses}" stroke-width="1.8"/>`);
    parts.push(`<path d="M${hx - 1.5} ${eyeY} l3 0" stroke="${look.glasses}" stroke-width="1.8"/>`);
    parts.push(`<path d="M${hx - 10} ${eyeY - 1} l-4 2" stroke="${look.glasses}" stroke-width="1.6"/><path d="M${hx + 10} ${eyeY - 1} l4 2" stroke="${look.glasses}" stroke-width="1.6"/>`);
  }

  // ---- nose ----
  parts.push(`<path d="M${hx - 1} ${eyeY + 3} l-1.5 5 q1.5 1.5 3.5 0" stroke="${skinDark}" stroke-width="1.4" fill="none"/>`);

  // ---- mask (medical) ----
  if (look.mask) {
    parts.push(`<path d="M${hx - hw + 2} ${eyeY + 5} L${hx + hw - 2} ${eyeY + 5} L${hx + hw - 4} ${jaw + 1} Q${hx} ${jaw + 5} ${hx - hw + 4} ${jaw + 1} Z" fill="${look.mask}"/>`);
    parts.push(`<path d="M${hx - hw + 2} ${eyeY + 5} L${hx + hw - 2} ${eyeY + 5}" stroke="${shade(look.mask, -30)}" stroke-width="1.4"/>`);
  } else {
    // ---- mouth ----
    const mouthY = hy + 9;
    const lips = look.lips;
    if (mood === 'smile') {
      parts.push(`<path d="M${hx - 6} ${mouthY - 1} Q${hx} ${mouthY + 5} ${hx + 6} ${mouthY - 1}" ${lips ? `fill="${lips}" stroke="${lips}"` : `fill="none" stroke="${skinDark}"`} stroke-width="2.2" stroke-linecap="round"/>`);
    } else if (mood === 'sad' || mood === 'worried') {
      parts.push(`<path d="M${hx - 5} ${mouthY + 2} Q${hx} ${mouthY - 2} ${hx + 5} ${mouthY + 2}" fill="none" stroke="${lips || skinDark}" stroke-width="2.2" stroke-linecap="round"/>`);
    } else if (mood === 'stern') {
      parts.push(`<path d="M${hx - 5} ${mouthY} l10 0" stroke="${lips || skinDark}" stroke-width="2.2" stroke-linecap="round"/>`);
    } else {
      parts.push(`<path d="M${hx - 5} ${mouthY} q5 3 10 0" fill="none" stroke="${lips || skinDark}" stroke-width="2.2" stroke-linecap="round"/>`);
    }

    // ---- mustache / beard ----
    if (look.mustache) parts.push(`<path d="M${hx - 7} ${mouthY - 5} q7 -3 14 0 q-4 4 -7 3 q-3 1 -7 -3 Z" fill="${look.mustache}"/>`);
    if (look.beard) parts.push(`<path d="M${hx - hw + 2} ${hy + 4} Q${hx - hw + 3} ${jaw + 3} ${hx} ${jaw + 5} Q${hx + hw - 3} ${jaw + 3} ${hx + hw - 2} ${hy + 4} L${hx + hw - 5} ${hy + 6} Q${hx + hw - 6} ${jaw - 2} ${hx} ${jaw - 1} Q${hx - hw + 6} ${jaw - 2} ${hx - hw + 5} ${hy + 6} Z" fill="${look.beard}"/>`);
  }

  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">${parts.join('')}</svg>`;
}
