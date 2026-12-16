import type { Furniture } from "@/domain/petGrowth";
import { ROOM } from "../theme";
import { circle, ellipse, group, path, rect, type ArtNode, type GroupShape } from "./shapes";

/**
 * Sipsik's room in the 300×215 stage space: furniture the couple unlocked, drawn
 * behind the cat. The floor line is around y≈208.
 */
const PIECES: Record<Furniture, () => ArtNode> = {
  rug: () =>
    group([
      ellipse(150, 206, 104, 11, { fill: ROOM.rug }),
      ellipse(150, 206, 84, 8, { stroke: ROOM.rugStripe, width: 2.5, fill: null }),
      ellipse(150, 206, 62, 5, { stroke: ROOM.rugStripe, width: 2, fill: null, alpha: 0.7 }),
    ]),
  cushion: () =>
    group([
      ellipse(150, 203, 72, 12, { fill: ROOM.cushion, stroke: ROOM.cushionEdge, width: 2.5 }),
      path("M92 200q58 -11 116 0", { stroke: ROOM.cushionEdge, width: 1.5, fill: null, alpha: 0.6 }),
    ]),
  scratcher: () =>
    group([
      rect(4, 199, 34, 9, { fill: ROOM.woodDark, r: 3 }),
      rect(14, 104, 14, 96, { fill: ROOM.rope }),
      path(
        "M14 116h14M14 128h14M14 140h14M14 152h14M14 164h14M14 176h14M14 188h14",
        { stroke: ROOM.wood, width: 1.5, fill: null },
      ),
      rect(2, 96, 38, 9, { fill: ROOM.wood, r: 3 }),
      circle(33, 108, 3.5, { fill: ROOM.heart }),
      path("M33 104v-4", { stroke: ROOM.cord, width: 1, fill: null }),
    ]),
  picture: () =>
    group([
      rect(16, 18, 44, 36, { fill: ROOM.frame, r: 3 }),
      rect(20, 22, 36, 28, { fill: ROOM.canvas, r: 2 }),
      path("M38 44c-8-5-11-9-11-13a5 5 0 0 1 11-2a5 5 0 0 1 11 2c0 4-3 8-11 13z", {
        fill: ROOM.heart,
      }),
    ]),
  plant: () =>
    group([
      path("M262 170q-16-22-4-42q10 18 4 42z", { fill: ROOM.leaf }),
      path("M268 170q2-30 20-38q-2 24-20 38z", { fill: ROOM.leafLight }),
      path("M265 172q-18-8-24-26q20 4 24 26z", { fill: ROOM.leafLight }),
      path("M270 172q12-16 28-14q-8 14-28 14z", { fill: ROOM.leaf }),
      path("M252 170h32l-5 36h-22z", { fill: ROOM.pot }),
      rect(250, 166, 36, 7, { fill: ROOM.pot, r: 2 }),
    ]),
  garland: () => {
    const bulbs: ArtNode[] = [];
    for (let i = 0; i < 9; i++) {
      const x = 112 + i * 21;
      const t = (x - 110) / 180;
      const y = 8 + 16 * 4 * t * (1 - t);
      bulbs.push(ellipse(x, y + 5, 3.2, 4.4, { fill: ROOM.bulbs[i % ROOM.bulbs.length] }));
    }
    return group([path("M110 8q90 32 180 0", { stroke: ROOM.cord, width: 1.4, fill: null }), ...bulbs]);
  },
  lamp: () =>
    group([
      circle(124, 46, 24, { fill: ROOM.light, alpha: 0.45 }),
      path("M124 0v26", { stroke: ROOM.cord, width: 1.6, fill: null }),
      path("M112 40l6-14h12l6 14z", { fill: ROOM.shade, stroke: ROOM.cord, width: 1.2 }),
      circle(124, 42, 3.5, { fill: ROOM.light }),
    ]),
  fishbowl: () =>
    group([
      path("M66 64h44", { stroke: ROOM.woodDark, width: 4, fill: null, cap: "round" }),
      circle(88, 48, 15, { fill: ROOM.glass, stroke: ROOM.water, width: 1.5 }),
      path("M74 50q14 6 28 0v6a14 14 0 0 1 -28 0z", { fill: ROOM.water, alpha: 0.8 }),
      ellipse(86, 53, 5, 3, { fill: ROOM.fish }),
      path("M91 53l5-3v6z", { fill: ROOM.fish }),
    ]),
};

/** Back-to-front order so the rug lies under the cushion and wall items stay behind */
const ORDER: readonly Furniture[] = [
  "picture",
  "fishbowl",
  "garland",
  "lamp",
  "plant",
  "scratcher",
  "rug",
  "cushion",
];

/** The room itself, always there: wall, window (snowy in the New Year season), floor */
export function roomBase(festive: boolean): GroupShape {
  const stripes: ArtNode[] = [];
  for (let x = 12; x < 300; x += 24) stripes.push(rect(x, 0, 10, 176, { fill: ROOM.wallStripe }));
  const planks: ArtNode[] = [];
  for (let y = 186; y < 215; y += 10) planks.push(path(`M0 ${y}h300`, { stroke: ROOM.floorLine, width: 1, fill: null }));
  const flakes: ArtNode[] = festive
    ? [
        [204, 44, 2],
        [222, 38, 1.6],
        [236, 54, 2.2],
        [212, 66, 1.5],
        [230, 76, 2],
        [244, 40, 1.4],
      ].map(([x = 0, y = 0, r = 1]) => circle(x, y, r, { fill: ROOM.snow }))
    : [];
  return group([
    rect(0, 0, 300, 176, { fill: ROOM.wall }),
    ...stripes,
    rect(190, 28, 62, 62, { fill: ROOM.windowFrame, r: 3 }),
    rect(195, 33, 52, 52, { fill: ROOM.sky }),
    rect(195, 62, 52, 23, { fill: ROOM.skyLow }),
    festive && path("M195 85q26-12 52 0z", { fill: ROOM.snow }),
    ...flakes,
    path("M221 33v52M195 59h52", { stroke: ROOM.windowFrame, width: 3, fill: null }),
    path("M186 24q8 36 2 72h10q-4-36 2-72z", { fill: ROOM.curtain, stroke: ROOM.curtainShade, width: 1 }),
    path("M256 24q-8 36-2 72h-10q4-36-2-72z", { fill: ROOM.curtain, stroke: ROOM.curtainShade, width: 1 }),
    path("M182 24h78", { stroke: ROOM.cord, width: 2.5, fill: null, cap: "round" }),
    rect(0, 176, 300, 39, { fill: ROOM.floor }),
    ...planks,
    rect(0, 172, 300, 6, { fill: ROOM.baseboard }),
  ]);
}

export function roomArt(items: readonly Furniture[]): GroupShape {
  return group(ORDER.filter((f) => items.includes(f)).map((f) => PIECES[f]()));
}
