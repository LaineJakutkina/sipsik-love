/** Deployment settings. Override with VITE_API_URL / VITE_BOT_USERNAME in `.env`. */
export const config = {
  apiUrl:
    import.meta.env.VITE_API_URL ?? "https://mkjjqvywkwzwdscihibm.supabase.co/functions/v1/api",
  /** Saves the language the bot writes Telegram messages in */
  langUrl:
    import.meta.env.VITE_LANG_URL ?? "https://mkjjqvywkwzwdscihibm.supabase.co/functions/v1/lang",
  /** The couple's tamagotchi on the Games tab */
  petUrl:
    import.meta.env.VITE_PET_URL ?? "https://mkjjqvywkwzwdscihibm.supabase.co/functions/v1/pet",
  /** The couple's year in numbers */
  recapUrl:
    import.meta.env.VITE_RECAP_URL ??
    "https://mkjjqvywkwzwdscihibm.supabase.co/functions/v1/recap",
  botUsername: import.meta.env.VITE_BOT_USERNAME ?? "SipsikLoveBot",
  /** Browser demo build: a pretend server in localStorage instead of Supabase and Telegram */
  demo: import.meta.env.VITE_DEMO === "1",
} as const;
