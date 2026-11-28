# canclid.org

Home page of CanCLID (粵語計算語言學基礎建設組, Cantonese Computational Linguistics Infrastructure Development Workgroup). One page: a pinned three.js scene of the West River (西江) that the scroll drives from 南寧 to the sea, with a panel of projects per chapter, then the full project list and contact.

## Commands

- `npm run dev` / `npm run build` / `npm run preview`
- `npm run font` rebuilds the font subset after a build (needs `fonts-src/KuMincho-R.woff2` and `pyftsubset`)

## Layout of the code

- `src/pages/index.astro`: all markup and copy. Chapters are the `chapters` array in the frontmatter; their order must match `CHAPTERS` in `src/data/river.ts`.
- `src/data/projects.ts`: the project list. `src/data/river.ts`: geography as longitude/latitude, camera keyframes, scroll ranges, scenery placement; exports `DATA`, the only thing the scene reads.
- `src/scripts/scene.ts`: the three.js scene and the scroll logic. It finds DOM by class (`.stage`, `.pin`, `.gl`, `.labels`, `.panel`, `.hero`, `.mark`) and labels by `data-c`. If WebGL is missing it adds `nogl` to `<html>` and the flat SVG map (`FlatMap.astro`) shows instead.
- `src/styles/global.css`: one stylesheet, plain CSS, custom properties at the top.
- `src/components/Jyutping.astro`: build-time Jyutping via the `to-jyutping` package; tone digits are wrapped in `<b>` (styled red).

## Rules for content

- Copy is written Cantonese (粵文) in Traditional characters. The page serves the whole Cantonese-speaking region, not Hong Kong alone.
- Only verified facts: do not invent numbers, partners, descriptions or licences. Unknowns are marked 「待確認」 on the page (see README for the open list).
- Every Jyutping string comes from to-jyutping, never typed by hand.
- The headline is 「我哋係／現代粵語嘅技術標準／嘅創始團隊」 in three parts set apart by size and colour; the full name 粵語計算語言學基礎建設組 appears in the header, under the headline and in the footer.

## Rules for the look

- One typeface: Ku Mincho (commercial; see README). System monospace only for literal code.
- Ground #F5F5F5, ink #12151C, brick red #C83422 (the main stem, kapok flowers, tone digits, hover), blue #2A5F8F (tributaries, coast, sea), green #1F7A5F / #17604B (hills, sight labels). No other colour fields, no boxes, no shadows, hairlines only.
- The red main stem is the spine of the page. Sights along it are line drawings that rise as the camera comes near; they are schematic and far larger than life.
- Any new city or sight goes in `src/data/river.ts` with real coordinates; add its drawing in `scene.ts`.
- Respect `prefers-reduced-motion` (the scene stops animating and the camera jumps).
- When copy changes add characters, the font subset must be rebuilt or the full font provided (README).

## Checks before calling a change done

- `npm run build` passes.
- The river is visible in every chapter at 1440x900 and 390x844, and no label or panel covers the stem.
- On phones the open panel must not be fully opaque (`rgba(245,245,245,.97)`): an opaque panel over the lower half of the canvas blanked the WebGL layer in testing.
