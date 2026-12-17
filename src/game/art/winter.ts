import { BRAND, WINTER } from "../theme";
import { circle, ellipse, group, path, rect, type GroupShape, type Paint } from "./shapes";

/** New Year backdrop in the 300×215 design space: sky, garland, two fir trees and a snowdrift */

const outline: Paint = { stroke: BRAND.navy, width: 2, join: "round" };
const BULB_COLORS = [WINTER.red, WINTER.gold, WINTER.green, BRAND.peach] as const;

/** Bulbs hang under the wire `M0 14 Q75 34 150 14 Q225 34 300 14` */
function garland() {
  const bulbs = [0, 150].flatMap((offset, half) =>
    [0.125, 0.375, 0.625, 0.875].map((t, i) =>
      ellipse(offset + 150 * t, 18 + 40 * t * (1 - t), 3, 4, {
        fill: BULB_COLORS[(half * 4 + i) % BULB_COLORS.length],
      }),
    ),
  );
  return group([
    path("M0 14Q75 34 150 14Q225 34 300 14", { stroke: BRAND.navy, width: 1.5 }),
    ...bulbs,
  ]);
}

function firTree(cx: number) {
  return group([
    group(
      [
        rect(cx - 5, 196, 10, 10, { fill: WINTER.trunk }),
        path(`M${cx} 150L${cx - 26} 200H${cx + 26}Z`, { fill: WINTER.pine }),
        path(`M${cx} 128L${cx - 21} 168H${cx + 21}Z`, { fill: WINTER.pineMid }),
        path(`M${cx} 106L${cx - 15} 140H${cx + 15}Z`, { fill: WINTER.pineTop }),
      ],
      { style: outline },
    ),
    path(
      `M${cx} 94l3 6.5h7l-5.5 4.3 2 6.8-6.5-4-6.5 4 2-6.8-5.5-4.3h7z`,
      { fill: WINTER.gold, ...outline, width: 1.5 },
    ),
    circle(cx - 9, 186, 3, { fill: WINTER.red }),
    circle(cx + 8, 160, 3, { fill: WINTER.gold }),
    circle(cx - 5, 135, 2.6, { fill: BRAND.peach }),
    circle(cx + 12, 192, 2.6, { fill: WINTER.snow }),
  ]);
}

export function winterBackdrop(): GroupShape {
  return group([
    rect(0, 0, 300, 215, { fill: WINTER.sky }),
    garland(),
    firTree(30),
    firTree(270),
    path("M0 198Q40 186 80 196Q120 206 160 196Q200 186 240 194Q270 198 300 192V215H0Z", {
      fill: WINTER.snow,
    }),
  ]);
}

/**
 * New Year sleigh for the intro, in the cat's 300×215 design space: the cat sits inside,
 * so the sleigh is drawn over its lower body. Runners curl up at the front (right).
 */
export function sleighArt(): GroupShape {
  return group([
    path("M34 206h214q26 0 30-22q2-10-8-12", {
      stroke: WINTER.runner,
      width: 6,
      cap: "round",
      join: "round",
      fill: null,
    }),
    path("M78 196v10M150 196v10M222 196v10", { stroke: WINTER.runner, width: 5, cap: "round", fill: null }),
    path("M44 150h196q22 0 22 22v8q0 16-16 16H70q-26 0-26-26z", {
      fill: WINTER.sleigh,
      stroke: WINTER.sleighDark,
      width: 3,
      join: "round",
    }),
    path("M56 166h176", { stroke: WINTER.gold, width: 3, cap: "round", fill: null }),
    path("M92 178l6-6 6 6-6 6zM146 178l6-6 6 6-6 6zM200 178l6-6 6 6-6 6z", { fill: WINTER.gold }),
    path("M262 176h22", { stroke: WINTER.sleighDark, width: 3, cap: "round", fill: null }),
  ]);
}
