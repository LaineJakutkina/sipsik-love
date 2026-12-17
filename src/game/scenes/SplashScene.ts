import { Container, Graphics } from "pixi.js";
import { buildArt } from "../art/buildArt";
import { group } from "../art/shapes";
import { sleighArt } from "../art/winter";
import { composeCharacter, type CharacterLook } from "../character/compose";
import { DESIGN_HEIGHT, DESIGN_WIDTH, GROUND } from "../character/geometry";
import { ITEM_ART } from "../character/items";
import { Scene, type Viewport } from "../engine/Scene";
import { BRAND, WINTER } from "../theme";

/** How long the truck takes to cross the screen */
const DRIVE_MS = 2600;
/** Mice running behind the truck: distance behind it and hop phase */
const MICE = [
  { gap: 0.12, phase: 0 },
  { gap: 0.3, phase: 140 },
  { gap: 0.46, phase: 70 },
] as const;
const MOUSE_FOOT: readonly [number, number] = [50, 208];
const HOP_MS = 220;
const BUMP_MS = 180;
const DUST_EVERY_MS = 70;
const DUST_LIFE_MS = 520;
const DASH = 26;
/** New Year: mice run ahead of the sleigh, pulling it on ropes */
const PULL = [
  { gap: 0.06, phase: 0, lift: 0 },
  { gap: 0.2, phase: 110, lift: 10 },
  { gap: 0.34, phase: 55, lift: 0 },
] as const;
/** Where the ropes are tied to the sleigh front, in design space */
const HOOK: readonly [number, number] = [284, 176];
const FLAKES = 46;

interface Flake {
  g: Graphics;
  speed: number;
  sway: number;
}

interface Puff {
  g: Graphics;
  born: number;
}

/**
 * Intro: the cat drives its truck across the screen with a few mice chasing it.
 * In the New Year season (`look.festive`) it rides a sleigh in its gnome hat, the mice
 * pull it on ropes, and snow falls. Plays once and calls `onDone`; the Vue side may end
 * it earlier on tap.
 */
export class SplashScene extends Scene {
  private readonly road = new Graphics();
  private readonly dust = new Container();
  private readonly rig: Container;
  private readonly mice: Container[];
  private readonly puffs: Puff[] = [];
  private readonly onDone: () => void;
  private readonly festive: boolean;
  private readonly ropes = new Graphics();
  private readonly snow = new Container();
  private flakes: Flake[] = [];
  private unit = 1;
  private groundY = 0;
  private lastPuff = 0;
  private finished = false;

  constructor(look: CharacterLook, onDone: () => void) {
    super();
    this.onDone = onDone;
    this.festive = !!look.festive;
    const worn = { ...look.worn, bike: false, skate: false, truck: !this.festive };
    const cat = buildArt(composeCharacter({ ...look, mood: "happy", worn }));
    this.rig = this.festive ? new Container() : cat;
    if (this.festive) this.rig.addChild(cat, buildArt(sleighArt()));
    this.mice = MICE.map(() => {
      const mouse = ITEM_ART.mouse?.();
      const node = buildArt(group(mouse ? [mouse] : []));
      node.pivot.set(...MOUSE_FOOT);
      return node;
    });
    this.addChild(this.snow, this.road, this.dust, this.ropes, ...this.mice, this.rig);
  }

  private makeSnow({ width, height }: Viewport) {
    this.snow.removeChildren().forEach((c) => c.destroy());
    this.flakes = Array.from({ length: FLAKES }, () => {
      const r = 1 + Math.random() * 2.2;
      const g = new Graphics().circle(0, 0, r).fill({ color: WINTER.snow, alpha: 0.55 + Math.random() * 0.4 });
      g.position.set(Math.random() * width, Math.random() * height);
      this.snow.addChild(g);
      return { g, speed: 0.4 + r * 0.25, sway: Math.random() * Math.PI * 2 };
    });
  }

  protected override onResize({ width, height }: Viewport) {
    this.unit = Math.min((width * 0.62) / DESIGN_WIDTH, (height * 0.82) / DESIGN_HEIGHT);
    this.groundY = height * 0.86;
    this.rig.scale.set(this.unit);
    this.rig.pivot.set(0, GROUND[1]);
    for (const m of this.mice) m.scale.set(this.unit * (this.festive ? 1.7 : 1.15));
    if (this.festive) this.makeSnow({ width, height });
  }

  protected override onUpdate() {
    const { width } = this.viewport;
    const rigW = DESIGN_WIDTH * this.unit;
    const trail = width * 0.5;
    const lead = this.festive ? width * 0.42 : 0;
    const p = Math.min(1, this.time / DRIVE_MS);
    const x = -rigW - lead + p * (width + rigW + lead + (this.festive ? 0 : trail));

    const bump = Math.abs(Math.sin(this.time / BUMP_MS)) * 2 * this.unit;
    this.rig.position.set(x, this.groundY - bump);
    if (this.festive) this.pullSleigh(x, width);
    else {
      this.mice.forEach((m, i) => {
        const { gap, phase } = MICE[i] ?? MICE[0];
        const hop = Math.abs(Math.sin((this.time + phase) / HOP_MS)) * 14 * this.unit;
        m.position.set(x - width * gap, this.groundY - hop);
        m.angle = Math.sin((this.time + phase) / HOP_MS) * 6;
      });
    }

    this.drawRoad(width);
    this.fallSnow();
    this.updateDust(x + 14 * this.unit);

    if (p >= 1 && !this.finished) {
      this.finished = true;
      this.onDone();
    }
  }

  /** Mice run ahead, each on a rope tied to the sleigh front */
  private pullSleigh(x: number, width: number) {
    const hookX = x + HOOK[0] * this.unit;
    const hookY = this.groundY + (HOOK[1] - GROUND[1]) * this.unit;
    this.ropes.clear();
    this.mice.forEach((m, i) => {
      const { gap, phase, lift } = PULL[i] ?? PULL[0];
      const hop = Math.abs(Math.sin((this.time + phase) / HOP_MS)) * 12 * this.unit;
      m.position.set(hookX + width * gap, this.groundY - hop - lift * this.unit);
      m.angle = Math.sin((this.time + phase) / HOP_MS) * 6;
      this.ropes
        .moveTo(hookX, hookY)
        .lineTo(m.x - 18 * this.unit, m.y - 14 * this.unit)
        .stroke({ color: WINTER.rope, width: 2.5 * this.unit });
    });
  }

  private fallSnow() {
    const { width, height } = this.viewport;
    for (const f of this.flakes) {
      f.g.y += f.speed;
      f.g.x += Math.sin(this.time / 600 + f.sway) * 0.35;
      if (f.g.y > height) {
        f.g.y = -4;
        f.g.x = Math.random() * width;
      }
    }
  }

  /** Dashed road that scrolls the other way, so the truck feels fast; in winter, a snowy track */
  private drawRoad(width: number) {
    if (this.festive) {
      // A soft snowdrift: a white band with round humps on top
      this.road.clear().rect(0, this.groundY + 8, width, this.viewport.height).fill(WINTER.snow);
      for (let hx = 0; hx < width + 40; hx += 46) {
        this.road.ellipse(hx, this.groundY + 9, 30, 9).fill(WINTER.snow);
      }
      return;
    }
    const y = this.groundY + 4;
    const shift = (this.time * 0.35) % (DASH * 2);
    this.road.clear();
    for (let dx = -shift; dx < width; dx += DASH * 2) {
      this.road.rect(dx, y, DASH, 3).fill({ color: BRAND.paper, alpha: 0.25 });
    }
  }

  private updateDust(backX: number) {
    if (this.time - this.lastPuff > DUST_EVERY_MS) {
      this.lastPuff = this.time;
      const g = new Graphics()
        .circle(0, 0, 7 * this.unit)
        .fill({ color: this.festive ? WINTER.snow : BRAND.paper, alpha: this.festive ? 0.85 : 0.5 });
      g.position.set(backX, this.groundY - 6 * this.unit);
      this.dust.addChild(g);
      this.puffs.push({ g, born: this.time });
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const puff = this.puffs[i];
      if (!puff) continue;
      const age = (this.time - puff.born) / DUST_LIFE_MS;
      if (age >= 1) {
        puff.g.destroy();
        this.puffs.splice(i, 1);
        continue;
      }
      puff.g.scale.set(1 + age * 1.6);
      puff.g.alpha = 1 - age;
      puff.g.y -= 0.3;
    }
  }
}
