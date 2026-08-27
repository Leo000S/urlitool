import { GamePhase } from "@prisma/client";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateGameCode(length = 6): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}

export const PHASE_ORDER: GamePhase[] = [
  "lobby",
  "suggesting",
  "selecting",
  "playing",
  "finished",
];

export function canAdvancePhase(current: GamePhase): GamePhase | null {
  const idx = PHASE_ORDER.indexOf(current);
  if (idx === -1 || idx >= PHASE_ORDER.length - 1) return null;
  return PHASE_ORDER[idx + 1];
}

export function canRevertPhase(current: GamePhase): GamePhase | null {
  const idx = PHASE_ORDER.indexOf(current);
  if (idx <= 0) return null;
  return PHASE_ORDER[idx - 1];
}

export const REVERT_LABELS: Partial<Record<GamePhase, string>> = {
  suggesting: "Wettphase abbrechen (→ Lobby)",
  selecting: "Zurück zur Wettphase",
  playing: "Zurück zur Auswahl",
  finished: "Bingo-Sieg rückgängig",
};

export function canUploadPhotos(phase: GamePhase): boolean {
  return phase === "playing" || phase === "finished";
}

export function canSubmitSuggestions(phase: GamePhase): boolean {
  return phase === "suggesting";
}

export function canSelectPicks(phase: GamePhase): boolean {
  return phase === "selecting";
}

export function canMarkHappened(phase: GamePhase): boolean {
  return phase === "playing" || phase === "finished";
}

export const MIN_BINGO_TARGET = 5;
export const MAX_BINGO_TARGET = 12;
export const DEFAULT_BINGO_TARGET = 5;
export const MAX_PHOTOS_PER_PARTICIPANT = 4;

/** @deprecated use game.bingoTarget */
export const REQUIRED_PICKS = DEFAULT_BINGO_TARGET;
