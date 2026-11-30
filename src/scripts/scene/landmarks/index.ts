// Regional 3D Gungbat architectural & cultural landmark builders across Lingnan.
import { buildGwongsaiLandmarks } from './gwongsai';
import { buildJyutsaiSaigongLandmarks } from './jyutsai-saigong';
import { buildNglingJyutbakLandmarks } from './ngling-jyutbak';
import { buildGwongzauSeijapLandmarks } from './gwongzau-seijap';
import { buildEstuaryLandmarks } from './estuary';
import { buildSingsiTroupe } from './singsi';
import { buildDungboAcademy } from './dungbo';
import { buildCangaaci } from './cangaaci';

export function buildAllLandmarks(ctx: any) {
  buildGwongsaiLandmarks(ctx);
  buildJyutsaiSaigongLandmarks(ctx);
  buildNglingJyutbakLandmarks(ctx);
  buildGwongzauSeijapLandmarks(ctx);
  buildDungboAcademy(ctx);
  buildCangaaci(ctx);
  const { starFerry } = buildEstuaryLandmarks(ctx);
  const { updateSingsi } = buildSingsiTroupe(ctx);
  return { starFerry, updateSingsi };
}
