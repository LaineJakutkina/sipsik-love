import { computed } from "vue";
import { daysBetween, isoToDay, nextOccurrence, today } from "@/domain/dates";
import { formatNumber, t, tn } from "@/domain/i18n";
import { itemProgress } from "@/domain/items";
import type { MoodId } from "@/domain/moods";
import type { UsTileId } from "@/domain/usTiles";
import { useSessionStore } from "@/stores/session";

export type { UsTileId };

export interface UsTile {
  id: UsTileId;
  emoji: string;
  title: string;
  status: string;
  /** Waits for you today: painted peach */
  hot: boolean;
}

const MOOD_EMOJI: Record<MoodId, string> = {
  happy: "😊",
  neutral: "🙂",
  tired: "😴",
  angry: "😤",
  tears: "🥲",
};

export function useTodayTiles() {
  const session = useSessionStore();

  return computed<UsTile[]>(() => {
    const s = session.app;
    const now = today();
    const tiles: UsTile[] = [];

    const mood = session.myMood;
    tiles.push({
      id: "mood",
      emoji: mood ? MOOD_EMOJI[mood] : "🙂",
      title: t("us.tiles.mood"),
      status: mood ? t(`domain.moods.names.${mood}`) : t("us.tiles.moodPick"),
      hot: !mood,
    });

    const tasks = s.tasks ?? [];
    if (tasks.length) {
      const done = tasks.filter((x) => x.done).length;
      tiles.push({
        id: "tasks",
        emoji: "✅",
        title: t("us.tiles.tasks"),
        status: t("us.tiles.tasksDone", { done, total: tasks.length }),
        hot: done < tasks.length,
      });
    }

    if (s.question) {
      const mine = !!s.question.mine;
      tiles.push({
        id: "question",
        emoji: "💬",
        title: t("us.tiles.question"),
        status: mine
          ? s.question.partner
            ? t("us.tiles.questionBoth")
            : t("us.tiles.questionMine")
          : t("us.tiles.questionWaits"),
        hot: !mine,
      });
    }

    const onTheWay = s.notes.sent.filter((n) => !n.delivered_at).length;
    tiles.push({
      id: "note",
      emoji: "💌",
      title: t(session.solo ? "us.tiles.noteSolo" : "us.tiles.note"),
      status: onTheWay ? tn("us.tiles.noteOnTheWay", onTheWay) : t("us.tiles.noteWrite"),
      hot: false,
    });

    if (s.partner || session.solo) {
      const said = (s.thanks ?? []).some((x) => x.who === "me" && isoToDay(x.created_at) === now);
      tiles.push({
        id: "thanks",
        emoji: "💛",
        title: t("us.tiles.thanks"),
        status: said ? t("us.tiles.thanksSaid") : t("us.tiles.thanksSay"),
        hot: !said,
      });
    }

    if (s.partner && (s.sos || s.talk)) {
      const active = !!s.sos?.mine || !!s.talk?.mine;
      tiles.push({
        id: "care",
        emoji: "🫂",
        title: t("us.tiles.care"),
        status: active ? t("us.tiles.careSent") : t("us.tiles.careAsk"),
        hot: false,
      });
    }

    const plan = s.plans
      .filter((p) => p.day >= now)
      .sort((a, b) => (a.day + (a.time ?? "")).localeCompare(b.day + (b.time ?? "")))[0];
    const birthday = s.birthdays
      .map((b) => ({ b, d: nextOccurrence(b.bdate) }))
      .sort((a, b) => a.d.localeCompare(b.d))[0];
    if (birthday) {
      tiles.push({
        id: "soon",
        emoji: "📅",
        title: t("us.tiles.soon"),
        status: plan ? plan.title : birthday.b.name,
        hot: false,
      });
    }

    const progress = itemProgress(s.couple.clicks);
    if (progress.next) {
      tiles.push({
        id: "items",
        emoji: "🧸",
        title: t("us.tiles.items"),
        status: t("us.tiles.itemsLeft", { n: formatNumber(progress.left) }),
        hot: false,
      });
    }

    const days = Math.max(0, daysBetween(s.couple.start_date, now));
    tiles.push({
      id: "stats",
      emoji: "💞",
      title: t(session.solo ? "us.tiles.statsSolo" : "us.tiles.stats"),
      status: tn("common.count.days", days),
      hot: false,
    });

    return tiles;
  });
}
