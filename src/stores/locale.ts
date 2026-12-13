import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { t } from "@/domain/i18n";
import { setMessageLanguage } from "@/services/api/client";
import type { MessageLanguage } from "@/services/api/contract";
import { storage } from "@/services/storage";
import { telegram } from "@/services/telegram";
import { applyLocale } from "@/shared/locale";
import {
  isLocaleId,
  languageName,
  localeInfo,
  LOCALES,
  resolveLocale,
} from "@/shared/locale/locales";

/** Follow the Telegram language instead of a fixed one */
export const AUTO_LANGUAGE = "auto";

const STORAGE_KEY = "sipsik.language";
const CLOUD_KEY = "language";

const isChoice = (v: string | null): v is string => !!v && (v === AUTO_LANGUAGE || isLocaleId(v));

const MESSAGE_LANGUAGES: readonly MessageLanguage[] = ["ru", "en", "et", "uk"];

/** The language the bot should write in: the shown one if the server has it, else English */
function messageLanguage(id: string): MessageLanguage {
  const language = localeInfo(id)?.language;
  return MESSAGE_LANGUAGES.find((l) => l === language) ?? "en";
}

/** Bot messages follow the app language; a failure is not shown, the next start retries */
function tellServer(id: string) {
  void setMessageLanguage(messageLanguage(id)).catch(() => undefined);
}

/**
 * The interface language. The choice is kept on the device (localStorage, instant at
 * start) and in Telegram CloudStorage (survives a cleared WebView and other devices).
 */
export const useLocaleStore = defineStore("locale", () => {
  const stored = storage.get(STORAGE_KEY);
  const choice = ref(isChoice(stored) ? stored : AUTO_LANGUAGE);
  let chosenHere = false;

  const systemLocale = computed(() =>
    resolveLocale(telegram.languageCode ?? navigator.language ?? ""),
  );
  /** Locale actually shown */
  const active = computed(() =>
    choice.value === AUTO_LANGUAGE ? systemLocale.value : choice.value,
  );

  const options = computed(() => [
    {
      value: AUTO_LANGUAGE,
      label: t("settings.language.auto", { name: languageName(systemLocale.value) }),
    },
    ...LOCALES.map((l) => ({ value: l.id, label: languageName(l.id) })),
  ]);

  function remember(next: string) {
    choice.value = next;
    storage.set(STORAGE_KEY, next);
  }

  async function choose(next: string) {
    if (!isChoice(next) || next === choice.value) return;
    chosenHere = true;
    remember(next);
    telegram.cloudSet(CLOUD_KEY, next);
    await applyLocale(active.value);
    tellServer(active.value);
  }

  /** Show the stored language at once, then take the one saved in Telegram if it differs */
  async function boot() {
    await applyLocale(active.value);
    tellServer(active.value);
    void telegram.cloudGet(CLOUD_KEY).then(async (saved) => {
      if (chosenHere || !isChoice(saved) || saved === choice.value) return;
      remember(saved);
      await applyLocale(active.value);
      tellServer(active.value);
    });
  }

  return { choice, active, options, choose, boot };
});
