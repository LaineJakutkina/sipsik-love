import { t } from "@/domain/i18n";
import { afterCare, canCare, levelsAt, type PetSnapshot } from "@/domain/petCare";
import { config } from "@/shared/config";
import { storage } from "../storage";
import { telegram } from "../telegram";
import { ApiError } from "./client";
import type { PetRequest } from "./contract";

const DEMO_KEY = "sipsik-demo-pet";

/** Browser demo: the pet lives in localStorage */
function demoPet(req: PetRequest): PetSnapshot {
  const now = Date.now();
  let snap: PetSnapshot;
  try {
    snap = JSON.parse(storage.get(DEMO_KEY) ?? "null") ?? fresh(now);
  } catch {
    snap = fresh(now);
  }
  if (req.action === "care" && canCare(levelsAt(snap, now), req.need)) {
    snap = afterCare(snap, req.need, now);
    storage.set(DEMO_KEY, JSON.stringify(snap));
  }
  return { ...snap, needs: levelsAt(snap, now), at: new Date(now).toISOString() };
}

/** A demo pet that already wants a few things */
const fresh = (now: number): PetSnapshot => ({
  needs: { food: 60, fun: 45, energy: 70, clean: 30 },
  at: new Date(now).toISOString(),
  last: null,
});

/** Call the tamagotchi function. Signed with Telegram init data like the main API. */
export async function petCall(req: PetRequest): Promise<PetSnapshot> {
  if (config.demo) return demoPet(req);
  const res = await fetch(config.petUrl, {
    method: "POST",
    headers: { "content-type": "application/json", "x-init-data": telegram.initData },
    body: JSON.stringify(req),
  });
  let data: (PetSnapshot & { error?: string }) | null = null;
  try {
    data = await res.json();
  } catch {
    // handled below
  }
  if (!data) throw new ApiError(t("services.api.noResponse"));
  if (!res.ok || data.error) throw new ApiError(data.error || t("services.api.serverError"));
  return data;
}
