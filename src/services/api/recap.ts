import type { YearRecap } from "@/domain/recap";
import { config } from "@/shared/config";
import { postSigned } from "./client";

/** The couple's year in numbers (Supabase function `recap`) */
export async function recapCall(year: number): Promise<YearRecap> {
  if (config.demo) {
    return {
      year,
      taps: 27474,
      days: 31,
      together: 21,
      tasks: 10,
      answers: 24,
      thanks: 12,
      memories: 3,
      notes: 9,
      wishes: 1,
      chores: 11,
      care: 14,
      mood: "happy",
      since: `${year}-11-09`,
    };
  }
  return postSigned<YearRecap>(config.recapUrl, { year });
}
