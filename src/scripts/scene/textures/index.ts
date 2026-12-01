// Gungbat procedural texture studio entry point.
import { seeded } from '../constants';
import { buildTerrainFoliageTextures } from './terrain-foliage';
import { buildArchitectureTextures } from './architecture';

// The two halves are painted one after the other from one stream of random numbers, in this order, and the
// page gets its turn between them (`breathe`, scene.ts): painting them is the dearest stage of building the
// scene.
export async function buildGungbatTextures(breathe: () => Promise<void>) {
  const rnd = seeded(2028);
  const base = buildTerrainFoliageTextures(rnd);
  await breathe();
  const arch = buildArchitectureTextures(rnd);
  return { ...base, ...arch };
}

export type GungbatTextures = Awaited<ReturnType<typeof buildGungbatTextures>>;
