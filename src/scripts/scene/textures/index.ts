// Gungbat procedural texture studio entry point.
import { seeded } from '../constants';
import { buildTerrainFoliageTextures } from './terrain-foliage';
import { buildArchitectureTextures } from './architecture';

export function buildGungbatTextures() {
  const rnd = seeded(2028);
  const base = buildTerrainFoliageTextures(rnd);
  const arch = buildArchitectureTextures(rnd);
  return { ...base, ...arch };
}

export type GungbatTextures = ReturnType<typeof buildGungbatTextures>;
