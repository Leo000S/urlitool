import { GamePhase } from "@prisma/client";

export const PHASE_LABELS: Record<GamePhase, string> = {
  lobby: "Benvenuti — Lobby",
  suggesting: "Wetten sammeln",
  selecting: "Bingo-Karte wählen",
  playing: "La Dolce Vita",
  finished: "Bingo!",
};

export function PhaseBadge({ phase }: { phase: GamePhase }) {
  return (
    <span className="badge-phase inline-block rounded-full px-3 py-1 text-xs font-medium">
      {PHASE_LABELS[phase]}
    </span>
  );
}

export function ItalyStripe() {
  return <div className="stripe-italy mx-auto mb-4 w-16" aria-hidden />;
}
