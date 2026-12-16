import {
  Container,
  Graphics,
  Rectangle,
  Text,
  type FederatedPointerEvent,
  type Ticker,
} from "pixi.js";
import type { MoodId } from "@/domain/moods";
import {
  dirtSpots,
  FOOD_EMOJI,
  isNapTime,
  isPetFood,
  isPetToy,
  lowestNeed,
  refuses,
  TOY_EMOJI,
  type PetCare,
  type PetFood,
  type PetLevels,
  type PetMode,
  type PetToy,
} from "@/domain/petCare";
import type { Furniture } from "@/domain/petGrowth";
import { buildArt } from "../art/buildArt";
import { roomArt, roomBase } from "../art/room";
import { CharacterView } from "../character/CharacterView";
import { CAT_SCALE, type CharacterLook } from "../character/compose";
import { DESIGN_HEIGHT, DESIGN_WIDTH, GROUND } from "../character/geometry";
import { Ease } from "../engine/easing";
import { Scene, type Viewport } from "../engine/Scene";
import { FONT_FAMILY, PET } from "../theme";
import { floatText } from "../ui/floatText";
import { SpeechBubble } from "../ui/SpeechBubble";

/** What the stage tells its owner */
export interface PetSceneEvents {
  /** A care action finished on the stage */
  done(care: PetCare): void;
  /** The cat would not eat this */
  refuse(food: PetFood): void;
  /** Progress of washing, lulling or the play round, 0–1 */
  progress(k: number): void;
  /** A moment worth a vibration */
  hit(kind: "light" | "medium" | "success"): void;
}

type Point = { x: number; y: number };

/** A point of the cat's design art as drawn (the art is scaled around the ground point) */
const onCat = (x: number, y: number): Point => ({
  x: GROUND[0] + (x - GROUND[0]) * CAT_SCALE,
  y: GROUND[1] + (y - GROUND[1]) * CAT_SCALE,
});
/** On the Games tab the cat is smaller, standing on the floor of its room */
const CAT_IN_ROOM = 0.68;
/** A point inside the cat box as seen on the stage */
const onStage = (p: Point): Point => ({
  x: GROUND[0] + (p.x - GROUND[0]) * CAT_IN_ROOM,
  y: GROUND[1] + (p.y - GROUND[1]) * CAT_IN_ROOM,
});
/** The mouth inside the cat box (for drawing) and on the stage (for aiming) */
const MOUTH_AT = onCat(150, 118);
const MOUTH = onStage(MOUTH_AT);
const BODY = {
  ...onStage(onCat(150, 130)),
  rx: 80 * CAT_SCALE * CAT_IN_ROOM,
  ry: 78 * CAT_SCALE * CAT_IN_ROOM,
};
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const inBody = (p: Point) => ((p.x - BODY.x) / BODY.rx) ** 2 + ((p.y - BODY.y) / BODY.ry) ** 2 <= 1;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const between = (a: number, b: number) => a + Math.random() * (b - a);
/** Frame-rate independent share of the way to move each frame */
const follow = (k: number, dt: number) => 1 - (1 - k) ** (dt / 16.7);

const BUBBLE_TOP = 10;
const EMOJI_RESOLUTION = 4;

const BOWL = { x: 40, y: 196 };
const FOOD_SPAWN = { x: 262, y: 186 };
/** Drop a treat this close to the mouth and the cat eats it */
const EAT_RADIUS = 34;
const CHEW_MS = 1000;

/** Dirt spots on the fur, in the cat's design coordinates: [x, y, radius] */
const SPOTS = [
  [105, 152, 8],
  [196, 160, 7],
  [138, 186, 6],
  [178, 128, 5],
  [96, 122, 5],
  [214, 136, 6],
] as const;
/** Finger travel over the fur (design px) that washes the cat clean */
const WASH_DISTANCE = 1400;
const BUBBLE_EVERY = 14;

/** Taps that lull the cat to sleep */
const LULL_TAPS = 5;
const NIGHT_ALPHA = 0.5;
const NAP_NIGHT_ALPHA = 0.28;
/** After falling asleep the cat sleeps on this long before the lights come back */
const SLEEP_AFTER_MS = 3200;
const WAKE_MS = 8000;

/** The play round */
const ROUND_MS = 15_000;
const WINDUP_MS = 380;
const JUMP_MS = 340;
const BACK_MS = 320;
const JUMP_REACH = 95;
const JUMP_HEIGHT = 34;
/** The toy must move this much between pounces to interest the cat */
const TEASE_DISTANCE = 28;
/** Catches plus half the misses needed for a full score */
const FULL_SCORE = 6;
/** How each toy follows the finger and how easy it is to catch */
const TOY = {
  yarn: { follow: 0.18, catch: 40, size: 30 },
  mouse: { follow: 0.32, catch: 34, size: 28 },
  laser: { follow: 1, catch: 24, size: 16 },
  feather: { follow: 0.08, catch: 30, size: 30 },
  butterfly: { follow: 0.12, catch: 28, size: 28 },
} as const satisfies Record<PetToy, { follow: number; catch: number; size: number }>;

type PlayPhase = "wait" | "windup" | "jump" | "back";

function emoji(char: string, size: number): Text {
  const t = new Text({
    text: char,
    style: { fontFamily: FONT_FAMILY, fontSize: size },
    resolution: EMOJI_RESOLUTION,
  });
  t.anchor.set(0.5);
  return t;
}

/**
 * The tamagotchi stage. In `idle` the cat lives on its own: yawns when tired, scratches
 * when dirty, rumbles when hungry, naps at night. Other modes are hands-on care:
 * drag a treat to its mouth, rub the fur clean, lull it with taps, play with a toy.
 */
export class PetScene extends Scene {
  private readonly events: PetSceneEvents;
  private readonly base = new Container();
  private festive: boolean | null = null;
  /** Design-space layers: behind the night (`rig`) and above it (`front`) */
  private readonly rig = new Container();
  private readonly front = new Container();
  private readonly room = new Container();
  private roomKey = "";
  private readonly bowl = new Graphics();
  /** Scales the cat down around its feet */
  private readonly catScale = new Container();
  /** Everything that moves with the cat when it jumps (offsets in cat-box units) */
  private readonly catBox = new Container();
  private readonly character: CharacterView;
  private readonly dirt = new Graphics();
  private readonly mouth = new Graphics();
  private readonly night = new Graphics();
  private readonly overlay = new Container();
  private bubble: SpeechBubble | null = null;
  private message: string | null = null;

  private look: CharacterLook;
  private levels: PetLevels | null = null;
  private mode: PetMode = "idle";
  private item: string | null = null;
  /** Face shown instead of the mood for a moment */
  private face: MoodId | null = null;
  private faceUntil = 0;
  private asleep = false;
  private nightAlpha = 0;
  private nightTarget = 0;
  private mouthOpen = 0;

  private pointer: Point | null = null;
  private downAt: { p: Point; t: number } | null = null;
  private held: Text | null = null;
  private dragging = false;
  private busy = false;

  private nextIdle = 0;
  private sleepUntil = 0;
  private wakeUntil = 0;

  private reported = -1;
  private washed = 0;
  private sinceBubble = 0;
  private lull = 0;

  private toy: Text | null = null;
  private toyTarget: Point = { x: 225, y: 150 };
  private teased = 0;
  private roundStart = 0;
  private catches = 0;
  private misses = 0;
  private phase: PlayPhase = "wait";
  private phaseAt = 0;

  constructor(look: CharacterLook, events: PetSceneEvents) {
    super();
    this.look = look;
    this.events = events;
    this.character = new CharacterView(this.tweens);
    this.catBox.addChild(this.character, this.dirt, this.mouth);
    this.catScale.addChild(this.catBox);
    this.catScale.pivot.set(GROUND[0], GROUND[1]);
    this.catScale.position.set(GROUND[0], GROUND[1]);
    this.catScale.scale.set(CAT_IN_ROOM);
    this.rig.addChild(this.base, this.room, this.bowl, this.catScale);
    this.addChild(this.rig, this.night, this.front, this.overlay);

    this.eventMode = "static";
    this.on("pointerdown", (e) => this.onDown(e));
    this.on("globalpointermove", (e) => this.onMove(e));
    this.on("pointerup", (e) => this.onUp(e));
    this.on("pointerupoutside", (e) => this.onUp(e));
    this.applyLook();
  }

  /* ---------- inputs from the owner ---------- */

  setLook(look: CharacterLook) {
    this.look = look;
    if (this.festive !== !!look.festive) {
      this.festive = !!look.festive;
      this.base.removeChildren().forEach((c) => c.destroy({ children: true }));
      this.base.addChild(buildArt(roomBase(this.festive)));
    }
    this.applyLook();
  }

  setNeeds(levels: PetLevels | null) {
    this.levels = levels;
    this.drawBowl();
    this.drawDirt();
  }

  /** Furniture placed in the room, drawn behind the cat */
  setRoom(items: readonly Furniture[]) {
    const key = [...items].sort().join();
    if (key === this.roomKey) return;
    this.roomKey = key;
    this.room.removeChildren().forEach((c) => c.destroy({ children: true }));
    if (items.length) this.room.addChild(buildArt(roomArt(items)));
  }

  setMode(mode: PetMode, item: string | null) {
    if (mode === this.mode && item === this.item) return;
    const wasSleep = this.mode === "sleep";
    this.leaveMode();
    this.mode = mode;
    this.item = item;
    if (mode !== "idle") {
      this.asleep = false;
      this.sleepUntil = 0;
      this.nightTarget = 0;
    }
    switch (mode) {
      case "idle":
        this.nextIdle = this.time + between(2500, 4500);
        if (wasSleep && this.asleep) this.sleepUntil = this.time + SLEEP_AFTER_MS;
        else this.nightTarget = 0;
        break;
      case "feed":
        if (item && isPetFood(item)) this.serve(item);
        break;
      case "wash":
        this.washed = 0;
        this.report(0);
        break;
      case "sleep":
        this.lull = 0;
        this.asleep = false;
        this.nightTarget = NIGHT_ALPHA;
        this.setFace("tired", Infinity);
        this.report(0);
        break;
      case "play":
        if (item && isPetToy(item)) this.startRound(item);
        break;
    }
    this.applyLook();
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

  /** Progress to the owner, only when it visibly changes */
  private report(k: number) {
    const rounded = Math.round(k * 100) / 100;
    if (rounded === this.reported) return;
    this.reported = rounded;
    this.events.progress(rounded);
  }

  /** Hearts burst, after any care */
  celebrate(label: string) {
    for (let i = 0; i < 8; i++) {
      this.addFloat(["💜", "🧡", "✨"][i % 3] ?? "💜", between(70, 230), between(60, 150), 18);
    }
    this.addFloat(label, 150, 70, 30);
  }

  /* ---------- modes ---------- */

  private leaveMode() {
    this.reported = -1;
    this.held?.destroy();
    this.held = null;
    this.toy?.destroy();
    this.toy = null;
    this.dragging = false;
    this.busy = false;
    this.catBox.position.set(0, 0);
    this.catBox.rotation = 0;
    this.face = null;
    if (this.mode === "wash") this.drawDirt();
  }

  private serve(food: PetFood) {
    const item = emoji(FOOD_EMOJI[food], 34);
    item.position.set(FOOD_SPAWN.x, FOOD_SPAWN.y);
    this.held = item;
    this.front.addChild(item);
    void this.tweens.run({
      duration: 260,
      easing: Ease.easeOut,
      update: (k) => item.destroyed || item.scale.set(0.4 + 0.6 * k),
    });
  }

  private async eat(food: PetFood) {
    const item = this.held;
    if (!item) return;
    this.busy = true;
    this.dragging = false;
    const from = { x: item.x, y: item.y };
    if (refuses(food)) {
      this.setFace("angry", 1200);
      this.events.refuse(food);
      this.events.hit("light");
      await this.tweens.run({
        duration: 520,
        easing: Ease.easeOut,
        update: (k) => {
          if (item.destroyed) return;
          item.position.set(from.x + 90 * k, from.y - 40 * Math.sin(k * Math.PI));
          item.rotation = k * 3;
          item.alpha = 1 - k;
        },
      });
      if (this.held !== item || this.mode !== "feed") return;
      item.destroy();
      this.held = null;
      this.busy = false;
      this.serve(food);
      return;
    }
    await this.tweens.run({
      duration: 240,
      easing: Ease.easeOut,
      update: (k) => {
        if (item.destroyed) return;
        item.position.set(from.x + (MOUTH.x - from.x) * k, from.y + (MOUTH.y - from.y) * k);
        item.scale.set(1 - k * 0.9);
      },
    });
    if (this.held !== item) return;
    item.destroy();
    this.held = null;
    this.setFace("happy", CHEW_MS + 600);
    this.events.hit("medium");
    await this.tweens.run({
      duration: CHEW_MS,
      update: (_, raw) => {
        this.mouthOpen = Math.abs(Math.sin(raw * Math.PI * 4)) * 0.8;
        if (Math.random() < 0.12) this.crumb();
      },
    });
    this.mouthOpen = 0;
    if (this.mode !== "feed") return;
    this.events.done({ need: "food", food });
  }

  private crumb() {
    const c = new Graphics().circle(0, 0, between(1.2, 2.2)).fill(PET.crumb);
    const x0 = MOUTH.x + between(-8, 8);
    const y0 = MOUTH.y + 6;
    c.position.set(x0, y0);
    this.front.addChild(c);
    const dx = between(-14, 14);
    void this.tweens
      .run({
        duration: 600,
        update: (k) => {
          if (c.destroyed) return;
          c.position.set(x0 + dx * k, y0 + 40 * k * k);
          c.alpha = 1 - k;
        },
      })
      .then(() => c.destroyed || c.destroy());
  }

  private rub(from: Point, to: Point) {
    if (this.busy || !inBody(to)) return;
    const step = dist(from, to);
    this.washed += step;
    this.sinceBubble += step;
    if (this.sinceBubble >= BUBBLE_EVERY) {
      this.sinceBubble = 0;
      this.soapBubble(to);
    }
    const k = clamp01(this.washed / WASH_DISTANCE);
    this.report(k);
    this.drawDirt(1 - k);
    this.catBox.rotation = Math.sin(this.time / 40) * 0.015;
    if (k >= 1) void this.washDone();
  }

  private soapBubble(at: Point) {
    const r = between(3, 7);
    const b = new Graphics()
      .circle(0, 0, r)
      .fill({ color: PET.bubble, alpha: 0.75 })
      .stroke({ color: PET.bubbleEdge, width: 1.2 });
    b.position.set(at.x + between(-6, 6), at.y + between(-6, 6));
    this.front.addChild(b);
    const y0 = b.y;
    void this.tweens
      .run({
        duration: between(700, 1100),
        update: (k) => {
          if (b.destroyed) return;
          b.y = y0 - 30 * k;
          b.alpha = 1 - k;
          b.scale.set(1 + 0.4 * k);
        },
      })
      .then(() => b.destroyed || b.destroy());
  }

  private async washDone() {
    this.busy = true;
    this.catBox.rotation = 0;
    this.setFace("happy", 1500);
    this.events.hit("success");
    for (let i = 0; i < 6; i++) this.addFloat("✨", between(90, 210), between(90, 180), 18);
    await this.wait(400);
    if (this.mode === "wash") this.events.done({ need: "clean" });
  }

  private lullTap() {
    if (this.asleep || this.busy) return;
    this.lull++;
    this.character.boop();
    this.events.hit("light");
    this.report(this.lull / LULL_TAPS);
    this.addFloat(this.lull % 2 ? "💜" : "z", MOUTH.x + between(22, 42), MOUTH.y - 36, 16);
    if (this.lull >= LULL_TAPS) void this.fallAsleep();
  }

  private async fallAsleep() {
    this.busy = true;
    this.asleep = true;
    this.face = null;
    this.applyLook();
    this.events.hit("success");
    await this.wait(900);
    if (this.mode === "sleep") this.events.done({ need: "energy" });
  }

  private startRound(toy: PetToy) {
    const t = emoji(TOY_EMOJI[toy], TOY[toy].size);
    this.toyTarget = { x: 225, y: 150 };
    t.position.set(this.toyTarget.x, this.toyTarget.y);
    this.toy = t;
    this.front.addChild(t);
    this.teased = 0;
    this.catches = 0;
    this.misses = 0;
    this.roundStart = this.time;
    this.phase = "wait";
    this.phaseAt = this.time + 900;
    this.setFace("neutral", Infinity);
    this.report(0);
  }

  private playStep(dt: number) {
    const toy = this.toy;
    const id = this.item;
    if (!toy || !id || !isPetToy(id)) return;
    const spec = TOY[id];
    const before = { x: toy.x, y: toy.y };
    const k = follow(spec.follow, dt);
    toy.x += (this.toyTarget.x - toy.x) * k;
    toy.y += (this.toyTarget.y - toy.y) * k;
    if (id === "feather") toy.rotation = Math.sin(this.time / 300) * 0.4;
    if (id === "butterfly") toy.y += Math.sin(this.time / 120) * 0.8;
    if (id === "yarn") toy.rotation += (toy.x - before.x) / 15;
    this.teased += dist(before, toy);

    const elapsed = this.time - this.roundStart;
    this.report(clamp01(elapsed / ROUND_MS));
    if (elapsed >= ROUND_MS && this.phase === "wait") {
      void this.endRound();
      return;
    }
    if (this.time < this.phaseAt) {
      if (this.phase === "windup") this.catBox.x = Math.sin(this.time / 25) * 2;
      return;
    }
    switch (this.phase) {
      case "wait":
        if (this.teased < TEASE_DISTANCE) {
          this.phaseAt = this.time + 500;
          return;
        }
        this.phase = "windup";
        this.phaseAt = this.time + WINDUP_MS;
        this.setFace("angry", WINDUP_MS + JUMP_MS);
        break;
      case "windup":
        this.phase = "jump";
        this.phaseAt = Infinity;
        void this.pounce(spec.catch);
        break;
      case "jump":
      case "back":
        break;
    }
  }

  private async pounce(reach: number) {
    const toy = this.toy;
    if (!toy) return;
    const dx = Math.max(-JUMP_REACH, Math.min(JUMP_REACH, toy.x - MOUTH.x));
    const dy = Math.max(-40, Math.min(20, toy.y - MOUTH.y));
    await this.tweens.run({
      duration: JUMP_MS,
      easing: Ease.easeOut,
      update: (k, raw) => {
        this.catBox.position.set(
          (dx * k) / CAT_IN_ROOM,
          (dy * k - JUMP_HEIGHT * Math.sin(raw * Math.PI)) / CAT_IN_ROOM,
        );
      },
    });
    if (!this.toy || this.mode !== "play") return;
    const landed = { x: MOUTH.x + dx, y: MOUTH.y + dy };
    if (dist(landed, this.toy) <= reach) {
      this.catches++;
      this.setFace("happy", 700);
      this.addFloat("🐾", landed.x, landed.y - 20, 20);
      this.events.hit("medium");
    } else {
      this.misses++;
      this.addFloat("💨", landed.x, landed.y, 16);
    }
    this.teased = 0;
    this.phase = "back";
    const from = { x: this.catBox.x, y: this.catBox.y };
    await this.tweens.run({
      duration: BACK_MS,
      easing: Ease.easeInOut,
      update: (k) => this.catBox.position.set(from.x * (1 - k), from.y * (1 - k)),
    });
    this.phase = "wait";
    this.phaseAt = this.time + between(500, 1100);
  }

  private async endRound() {
    this.phaseAt = Infinity;
    this.phase = "back";
    const score = clamp01((this.catches + this.misses / 2) / FULL_SCORE);
    this.setFace("happy", 1500);
    this.events.hit("success");
    await this.wait(300);
    if (this.mode === "play") this.events.done({ need: "fun", score, catches: this.catches });
  }

  /* ---------- life of its own ---------- */

  private idleStep() {
    const napping = isNapTime(new Date()) && this.time > this.wakeUntil;
    const sleeping = napping || this.time < this.sleepUntil;
    if (sleeping !== this.asleep) {
      this.asleep = sleeping;
      this.applyLook();
    }
    this.nightTarget = this.time < this.sleepUntil ? NIGHT_ALPHA : napping ? NAP_NIGHT_ALPHA : 0;
    if (this.asleep) {
      if (Math.random() < 0.012) this.addFloat("z", MOUTH.x + between(24, 42), MOUTH.y - 32, between(12, 18));
      return;
    }
    if (this.time < this.nextIdle || this.busy) return;
    this.nextIdle = this.time + between(6000, 11000);
    const lv = this.levels;
    if (!lv) return;
    const need = lowestNeed(lv);
    if (lv[need] < 55) {
      switch (need) {
        case "food":
          return void this.rumble();
        case "fun":
          return void this.sigh();
        case "energy":
          return void this.yawn();
        case "clean":
          return void this.scratch();
      }
    }
    const pick = Math.random();
    if (pick < 0.5) void this.purr();
    else if (pick < 0.8) void this.yawn();
    else void this.stretch();
  }

  private async rumble() {
    this.addFloat("🍽️", BOWL.x + 10, BOWL.y - 30, 18);
    this.setFace("tired", 1400);
    await this.shake(500, 1.6);
  }

  private async sigh() {
    this.addFloat("💭", MOUTH.x + 32, MOUTH.y - 40, 18);
    this.setFace("tired", 1500);
    await this.tweens.run({
      duration: 1200,
      update: (_, raw) => (this.catBox.y = 4 * Math.sin(raw * Math.PI)),
    });
  }

  private async yawn() {
    this.setFace("tired", 1500);
    await this.tweens.run({
      duration: 1300,
      update: (_, raw) => {
        const k = Math.sin(raw * Math.PI);
        this.mouthOpen = k;
        this.catBox.scale.set(1 - 0.02 * k, 1 + 0.03 * k);
        this.catBox.y = -6 * k;
      },
    });
    this.mouthOpen = 0;
    this.catBox.scale.set(1);
    this.catBox.y = 0;
  }

  private async scratch() {
    this.setFace("angry", 900);
    for (let i = 0; i < 4; i++) this.dust();
    await this.tweens.run({
      duration: 700,
      update: (_, raw) => (this.catBox.rotation = Math.sin(raw * Math.PI * 6) * 0.05 * (1 - raw)),
    });
    this.catBox.rotation = 0;
  }

  private dust() {
    const d = new Graphics().circle(0, 0, between(3, 6)).fill({ color: PET.dust, alpha: 0.6 });
    const x0 = BODY.x + between(-BODY.rx, BODY.rx);
    const y0 = BODY.y + between(0, BODY.ry * 0.8);
    d.position.set(x0, y0);
    this.front.addChild(d);
    const dx = between(-20, 20);
    void this.tweens
      .run({
        duration: 800,
        update: (k) => {
          if (d.destroyed) return;
          d.position.set(x0 + dx * k, y0 - 16 * k);
          d.alpha = 0.6 * (1 - k);
          d.scale.set(1 + k);
        },
      })
      .then(() => d.destroyed || d.destroy());
  }

  private async purr() {
    this.setFace("happy", 1600);
    this.addFloat("💜", MOUTH.x - 28, MOUTH.y - 30, 16);
    await this.wait(250);
    this.addFloat("💜", MOUTH.x + 28, MOUTH.y - 36, 14);
    await this.tweens.run({
      duration: 1200,
      update: (_, raw) => (this.catBox.rotation = Math.sin(raw * Math.PI * 2) * 0.025),
    });
    this.catBox.rotation = 0;
  }

  private async stretch() {
    await this.tweens.run({
      duration: 1100,
      update: (_, raw) => {
        const k = Math.sin(raw * Math.PI);
        this.catBox.scale.set(1 + 0.06 * k, 1 - 0.05 * k);
      },
    });
    this.catBox.scale.set(1);
  }

  private async shake(ms: number, amp: number) {
    await this.tweens.run({
      duration: ms,
      update: (_, raw) => (this.catBox.x = Math.sin(raw * Math.PI * 10) * amp * (1 - raw)),
    });
    this.catBox.x = 0;
  }

  /* ---------- pointer ---------- */

  private toDesign(e: FederatedPointerEvent): Point {
    const p = this.rig.toLocal(e.global);
    return { x: p.x, y: p.y };
  }

  private onDown(e: FederatedPointerEvent) {
    const p = this.toDesign(e);
    this.pointer = p;
    this.downAt = { p, t: this.time };
    if (this.mode === "feed" && this.held && !this.busy && dist(p, this.held) < 40) {
      this.dragging = true;
      this.held.scale.set(1.15);
    }
    if (this.mode === "play") this.toyTarget = p;
  }

  private onMove(e: FederatedPointerEvent) {
    if (!this.downAt) return;
    const p = this.toDesign(e);
    const prev = this.pointer ?? p;
    this.pointer = p;
    switch (this.mode) {
      case "feed":
        if (this.dragging && this.held) {
          // keep the treat above the finger so it stays visible
          this.held.position.set(p.x, p.y - 18);
          this.mouthOpen = dist(this.held, MOUTH) < EAT_RADIUS * 1.6 ? 0.6 : 0;
        }
        break;
      case "wash":
        this.rub(prev, p);
        break;
      case "play":
        this.toyTarget = p;
        break;
      case "idle":
      case "sleep":
        break;
    }
  }

  private onUp(e: FederatedPointerEvent) {
    const down = this.downAt;
    this.downAt = null;
    if (!down) return;
    const p = this.toDesign(e);
    const tap = dist(down.p, p) < 10 && this.time - down.t < 350;
    switch (this.mode) {
      case "feed": {
        const item = this.held;
        if (!this.dragging || !item) break;
        this.dragging = false;
        this.mouthOpen = 0;
        item.scale.set(1);
        const food = this.item;
        if (food && isPetFood(food) && dist(item, MOUTH) < EAT_RADIUS) void this.eat(food);
        else this.returnHeld(item);
        break;
      }
      case "sleep":
        if (tap && inBody(p)) this.lullTap();
        break;
      case "idle":
        if (tap && inBody(p)) this.petTap();
        break;
      case "wash":
        this.catBox.rotation = 0;
        break;
      case "play":
        break;
    }
  }

  private returnHeld(item: Text) {
    const from = { x: item.x, y: item.y };
    void this.tweens.run({
      duration: 300,
      easing: Ease.easeOut,
      update: (k) =>
        item.destroyed ||
        item.position.set(from.x + (FOOD_SPAWN.x - from.x) * k, from.y + (FOOD_SPAWN.y - from.y) * k),
    });
  }

  private petTap() {
    this.character.boop();
    this.events.hit("light");
    if (this.asleep) {
      this.wakeUntil = this.time + WAKE_MS;
      this.sleepUntil = 0;
      this.setFace("angry", 1400);
      this.addFloat("😾", MOUTH.x + 34, MOUTH.y - 36, 18);
      return;
    }
    this.addFloat(Math.random() < 0.5 ? "💜" : "🧡", MOUTH.x + between(-36, 36), MOUTH.y - 36, 16);
  }

  /* ---------- drawing ---------- */

  private setFace(mood: MoodId, ms: number) {
    this.face = mood;
    this.faceUntil = this.time + ms;
    this.applyLook();
  }

  private applyLook() {
    this.character.setLook({
      ...this.look,
      mood: this.asleep ? this.look.mood : (this.face ?? this.look.mood),
      sleeping: this.asleep,
    });
  }

  private addFloat(label: string, x: number, y: number, size: number) {
    this.front.addChild(floatText(this.tweens, label, x, y, size));
  }

  private wait(ms: number) {
    return this.tweens.run({ duration: ms, update: () => undefined });
  }

  private drawBowl() {
    const full = this.levels ? this.levels.food / 100 : 0.6;
    const g = this.bowl.clear();
    if (full > 0.05) {
      const h = 3 + 9 * full;
      for (let i = 0; i < 7; i++) {
        const x = BOWL.x - 15 + i * 5;
        const y = BOWL.y - 6 - h * Math.sin(((i + 0.5) / 7) * Math.PI);
        g.circle(x, y + 4, 3.4).fill(PET.kibble);
      }
    }
    g.ellipse(BOWL.x, BOWL.y - 4, 22, 6).fill(PET.bowlRim);
    g.moveTo(BOWL.x - 22, BOWL.y - 4)
      .lineTo(BOWL.x - 16, BOWL.y + 8)
      .lineTo(BOWL.x + 16, BOWL.y + 8)
      .lineTo(BOWL.x + 22, BOWL.y - 4)
      .closePath()
      .fill(PET.bowl)
      .stroke({ color: PET.bowlRim, width: 2 });
  }

  /** Dirt fades as `k` goes from 1 to 0 while washing */
  private drawDirt(k = 1) {
    const g = this.dirt.clear();
    const n = this.levels ? dirtSpots(this.levels.clean) : 0;
    for (const [x, y, r] of SPOTS.slice(0, n)) {
      const c = onCat(x, y);
      const rr = r * CAT_SCALE;
      g.circle(c.x, c.y, rr).fill({ color: PET.dirt, alpha: 0.5 * k });
      g.circle(c.x + rr * 0.8, c.y - rr * 0.4, rr * 0.6).fill({ color: PET.dirt, alpha: 0.45 * k });
      g.circle(c.x - rr * 0.7, c.y + rr * 0.5, rr * 0.45).fill({ color: PET.dirt, alpha: 0.4 * k });
    }
  }

  private drawMouth() {
    const g = this.mouth.clear();
    if (this.mouthOpen <= 0.02) return;
    const k = this.mouthOpen;
    g.ellipse(MOUTH_AT.x, MOUTH_AT.y + 3, 6 + 2 * k, 9 * k).fill(PET.mouth);
    g.ellipse(MOUTH_AT.x, MOUTH_AT.y + 3 + 5 * k, 4 * k, 3 * k).fill(PET.tongue);
  }

  private drawNight() {
    const { width, height } = this.viewport;
    this.night.clear().rect(0, 0, width, height).fill(PET.night);
    this.night.alpha = this.nightAlpha;
  }

  /* ---------- loop ---------- */

  protected override onUpdate(ticker: Ticker) {
    const dt = ticker.deltaMS;
    this.character.animate(this.time);
    if (this.face && this.time > this.faceUntil) {
      this.face = null;
      this.applyLook();
    }
    switch (this.mode) {
      case "idle":
        this.idleStep();
        break;
      case "play":
        this.playStep(dt);
        break;
      case "feed":
        if (this.held && !this.dragging && !this.busy) {
          this.held.y = FOOD_SPAWN.y + Math.sin(this.time / 300) * 3;
        }
        break;
      case "sleep":
        if (this.asleep && Math.random() < 0.02) {
          this.addFloat("z", MOUTH.x + between(24, 42), MOUTH.y - 32, between(12, 18));
        }
        break;
      case "wash":
        break;
    }
    if (this.nightAlpha !== this.nightTarget) {
      const step = dt / 600;
      this.nightAlpha =
        this.nightAlpha < this.nightTarget
          ? Math.min(this.nightTarget, this.nightAlpha + step)
          : Math.max(this.nightTarget, this.nightAlpha - step);
      this.night.alpha = this.nightAlpha;
    }
    this.drawMouth();
  }

  protected override onResize({ width, height }: Viewport) {
    const scale = Math.min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
    for (const layer of [this.rig, this.front]) {
      layer.scale.set(scale);
      layer.position.set((width - DESIGN_WIDTH * scale) / 2, (height - DESIGN_HEIGHT * scale) / 2);
    }
    this.hitArea = new Rectangle(0, 0, width, height);
    this.drawNight();
    this.layoutBubble();
  }

  private layoutBubble() {
    this.bubble?.place(this.viewport.width / 2, BUBBLE_TOP);
  }
}
