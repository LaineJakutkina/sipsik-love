import { Container, Graphics, type Ticker } from "pixi.js";
import { buildArt } from "../art/buildArt";
import { winterBackdrop } from "../art/winter";
import { CharacterView } from "../character/CharacterView";
import type { CharacterLook } from "../character/compose";
import { DESIGN_HEIGHT, DESIGN_WIDTH } from "../character/geometry";
import { Scene, type Viewport } from "../engine/Scene";
import { BRAND, WINTER } from "../theme";
import { floatText } from "../ui/floatText";
import { SpeechBubble } from "../ui/SpeechBubble";

const BUBBLE_TOP = 10;

/** Soft peach glow behind the cat: faint when idle, flashes on every tap */
const GLOW_RINGS = 5;
const GLOW_RING_ALPHA = 0.1;
const GLOW_IDLE = 0.3;
const GLOW_FADE_MS = 450;

/** Taps closer than this keep the combo going */
const COMBO_GAP_MS = 450;
const COMBO_EVERY = 10;
const FLOAT_SIZE = 17;
const FLOAT_SIZE_MAX = 27;
const BIG_SIZE = 26;
const BURST = ["💜", "🧡", "✨"] as const;
const BURST_COUNT = 12;

/** Snowflakes of the New Year backdrop: [x share of width, radius, seconds to fall, start offset 0–1] */
const FLAKES = [
  [0.05, 2.2, 9, 0],
  [0.14, 1.6, 11, 0.3],
  [0.23, 2.6, 8, 0.7],
  [0.32, 1.8, 12, 0.1],
  [0.41, 2.4, 10, 0.6],
  [0.5, 1.5, 9, 0.45],
  [0.59, 2.2, 11, 0.85],
  [0.68, 1.7, 8, 0.25],
  [0.77, 2.6, 12, 0.4],
  [0.86, 1.8, 10, 0.75],
  [0.95, 2.3, 9, 0.35],
  [0.1, 1.4, 13, 0.8],
  [0.63, 1.4, 13, 0.9],
  [0.37, 1.3, 14, 0.15],
] as const;
const FLAKE_SWAY = 6;

/** The cat at home: idles, reacts to taps and can say something */
export class HomeScene extends Scene {
  private readonly backdrop = buildArt(winterBackdrop());
  private readonly snow = new Graphics();
  private readonly glow = new Graphics();
  private readonly character = new CharacterView(this.tweens);
  private readonly overlay = new Container();
  private bubble: SpeechBubble | null = null;
  private message: string | null = null;
  /** 1 right after a tap, decays to 0 */
  private heat = 0;
  private combo = 0;
  private lastBoop = -Infinity;

  constructor(look: CharacterLook) {
    super();
    this.glow.alpha = GLOW_IDLE;
    this.addChild(this.backdrop, this.snow, this.glow, this.character, this.overlay);
    this.setLook(look);
  }

  setLook(look: CharacterLook) {
    this.character.setLook(look);
    this.backdrop.visible = this.snow.visible = !!look.festive;
  }

  /** Show (or hide with `null`) a speech bubble above the cat */
  say(message: string | null) {
    if (message === this.message) return;
    this.message = message;
    this.bubble?.destroy({ children: true });
    this.bubble = message ? new SpeechBubble(message, this.tweens) : null;
    if (this.bubble) this.overlay.addChild(this.bubble);
    this.layoutBubble();
  }

  /** Nudge the bubble, e.g. when tapped while tired */
  shakeBubble() {
    this.bubble?.wiggle();
  }

  /**
   * Visual reaction to a pet: squash, glow flash and a floating «+1» or heart.
   * Quick taps build a combo: the «+1» grows and every tenth shows «×N».
   */
  boop() {
    this.combo = this.time - this.lastBoop < COMBO_GAP_MS ? this.combo + 1 : 1;
    this.lastBoop = this.time;
    this.heat = 1;
    this.character.boop();
    const { width, height } = this.viewport;
    const x = width * (0.2 + Math.random() * 0.6);
    const y = height * (0.2 + Math.random() * 0.25);
    const size = Math.min(FLOAT_SIZE_MAX, FLOAT_SIZE + Math.floor(this.combo / 5) * 2);
    const label = Math.random() < 0.2 ? "💜" : "+1";
    this.overlay.addChild(floatText(this.tweens, label, x, y, size));
    if (this.combo % COMBO_EVERY === 0) {
      this.overlay.addChild(
        floatText(this.tweens, `×${this.combo}`, width / 2, height * 0.12, BIG_SIZE),
      );
    }
  }

  /** Burst of hearts with a big label, for round tap counts */
  celebrate(label: string) {
    this.heat = 1;
    const { width, height } = this.viewport;
    for (let i = 0; i < BURST_COUNT; i++) {
      const x = width * (0.08 + Math.random() * 0.84);
      const y = height * (0.2 + Math.random() * 0.5);
      this.overlay.addChild(floatText(this.tweens, BURST[i % BURST.length] ?? "💜", x, y, 20));
    }
    this.overlay.addChild(floatText(this.tweens, label, width / 2, height * 0.3, BIG_SIZE + 6));
  }

  protected override onUpdate(ticker: Ticker) {
    this.character.animate(this.time);
    if (this.heat > 0) this.heat = Math.max(0, this.heat - ticker.deltaMS / GLOW_FADE_MS);
    this.glow.alpha = GLOW_IDLE + (1 - GLOW_IDLE) * this.heat;
    if (this.snow.visible) this.drawSnow();
  }

  protected override onResize({ width, height }: Viewport) {
    const scale = Math.min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
    this.character.scale.set(scale);
    this.character.position.set(
      (width - DESIGN_WIDTH * scale) / 2,
      (height - DESIGN_HEIGHT * scale) / 2,
    );
    // the backdrop covers the whole stage, cropping the edges if the ratio differs
    const cover = Math.max(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
    this.backdrop.scale.set(cover);
    this.backdrop.position.set(
      (width - DESIGN_WIDTH * cover) / 2,
      (height - DESIGN_HEIGHT * cover) / 2,
    );
    this.drawGlow(width, height);
    this.layoutBubble();
  }

  /** Flakes fall from above the stage to below it, swaying a little */
  private drawSnow() {
    const { width, height } = this.viewport;
    const scale = Math.min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
    const seconds = this.time / 1000;
    this.snow.clear();
    for (const [share, radius, period, offset] of FLAKES) {
      const progress = (seconds / period + offset) % 1;
      const r = radius * scale;
      const sway = Math.sin(progress * Math.PI * 2) * FLAKE_SWAY * scale;
      this.snow
        .circle(share * width + sway, -r * 4 + progress * (height + r * 8), r)
        .fill(WINTER.snow);
    }
  }

  /** Concentric translucent circles read as one soft radial gradient */
  private drawGlow(width: number, height: number) {
    const radius = Math.min(width, height) * 0.62;
    this.glow.clear();
    for (let i = 0; i < GLOW_RINGS; i++) {
      this.glow
        .circle(width / 2, height * 0.56, radius * (1 - i / (GLOW_RINGS + 1)))
        .fill({ color: BRAND.peach, alpha: GLOW_RING_ALPHA });
    }
  }

  private layoutBubble() {
    this.bubble?.place(this.viewport.width / 2, BUBBLE_TOP);
  }
}
