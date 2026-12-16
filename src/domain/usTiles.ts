/** Tiles of the «Сегодня» grid on the Us tab */
export const US_TILES = [
  "mood",
  "tasks",
  "question",
  "note",
  "thanks",
  "care",
  "soon",
  "items",
  "stats",
] as const;
export type UsTileId = (typeof US_TILES)[number];
