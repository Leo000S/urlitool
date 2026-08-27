export const DEFAULT_PARTICIPANTS = [
  "Laura",
  "Jonas",
  "Jones",
  "Oli",
  "Max",
  "Sonja",
  "Vali",
  "Emilia",
  "Leo",
  "Eli",
  "Matze",
] as const;

export const HOST_NAME = "Leo";

/** Einziges Spiel — fester Code, kein neues Spiel anlegbar */
export const GAME_CODE = "ITALIA";

export type ParticipantName = (typeof DEFAULT_PARTICIPANTS)[number];

