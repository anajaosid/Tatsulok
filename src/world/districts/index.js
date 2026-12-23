// Districts are registered here as they are built out.

import { buildIbaba } from './ibaba.js';
import { buildStreet } from './street.js';
import { buildStairs } from './stairs.js';
import { buildUnder } from './under.js';
import { buildGitna } from './gitna.js';
import { buildLab } from './lab.js';
import { buildTuktok } from './tuktok.js';
import { buildApex } from './apex.js';

export function buildDistricts(world) {
  buildIbaba(world);
  buildStreet(world);
  buildStairs(world);
  buildUnder(world);
  buildGitna(world);
  buildLab(world);
  buildTuktok(world);
  buildApex(world);
}
