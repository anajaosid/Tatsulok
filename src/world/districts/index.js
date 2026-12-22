// Districts are registered here as they are built out.

import { buildIbaba } from './ibaba.js';
import { buildStreet } from './street.js';
import { buildStairs } from './stairs.js';
import { buildUnder } from './under.js';

export function buildDistricts(world) {
  buildIbaba(world);
  buildStreet(world);
  buildStairs(world);
  buildUnder(world);
}
