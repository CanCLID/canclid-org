// Regional 3D Gungbat architectural & cultural landmark builders across Lingnan.
import { buildGwongsaiLandmarks } from './gwongsai';
import { buildJyutsaiSaigongLandmarks } from './jyutsai-saigong';
import { buildNglingJyutbakLandmarks } from './ngling-jyutbak';
import { buildGwongzauSeijapLandmarks } from './gwongzau-seijap';
import { buildEstuaryLandmarks } from './estuary';
import { buildSingsiTroupe } from './singsi';
import { buildYeungkongKites } from './yeungkong-kite';
import { buildDungboAcademy } from './dungbo';
import { buildCangaaci } from './cangaaci';

// One region at a time, and the page gets its turn between two of them (`breathe`, scene.ts): together they
// are most of what building the scene costs.
export async function buildAllLandmarks(ctx: any, breathe: () => Promise<void>) {
  buildGwongsaiLandmarks(ctx);
  await breathe();
  buildJyutsaiSaigongLandmarks(ctx);
  await breathe();
  buildNglingJyutbakLandmarks(ctx);
  await breathe();
  buildGwongzauSeijapLandmarks(ctx);
  await breathe();
  buildDungboAcademy(ctx);
  buildCangaaci(ctx);
  await breathe();
  const { starFerry } = buildEstuaryLandmarks(ctx);
  await breathe();
  const { updateSingsi } = buildSingsiTroupe(ctx);
  await breathe();
  const kites = buildYeungkongKites(ctx);
  return { starFerry, updateSingsi, kites };
}
