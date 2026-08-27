"use client";

import { GamePhase } from "@prisma/client";
import { REVERT_LABELS } from "@/lib/game-logic";

const NEXT_LABELS: Partial<Record<GamePhase, string>> = {
  lobby: "Wetten sammeln starten",
  suggesting: "Zur Auswahl",
  selecting: "Urlaub starten",
};

export function PhaseControls({
  phase,
  isHost,
  onAdvance,
  onRevert,
  loading,
  allSelected,
}: {
  phase: GamePhase;
  isHost: boolean;
  onAdvance: () => void;
  onRevert?: () => void;
  loading?: boolean;
  allSelected?: boolean;
}) {
  if (!isHost) return null;

  const label = NEXT_LABELS[phase];
  const revertLabel = REVERT_LABELS[phase];
  const canAdvance = label && phase !== "playing" && phase !== "finished";

  return (
    <div className="space-y-2">
      {canAdvance && (
        <>
          {phase === "selecting" && !allSelected ? (
            <div className="space-y-2">
              <p className="text-center text-sm text-[var(--muted)]">
                Warte auf alle — oder erzwinge den Start:
              </p>
              <button
                onClick={onAdvance}
                disabled={loading}
                className="w-full rounded-full border border-[var(--accent)] py-3 font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)]/10 disabled:opacity-50"
              >
                {loading ? "…" : "Urlaub trotzdem starten"}
              </button>
            </div>
          ) : (
            <button
              onClick={onAdvance}
              disabled={loading}
              className="btn-primary w-full py-3 disabled:opacity-50"
            >
              {loading ? "…" : label}
            </button>
          )}
        </>
      )}

      {revertLabel && onRevert && (
        <button
          onClick={onRevert}
          disabled={loading}
          className="w-full rounded-full border border-[var(--italy-red)]/40 py-2.5 text-sm font-medium text-[var(--italy-red)] transition hover:bg-[var(--italy-red)]/8 disabled:opacity-50"
        >
          {loading ? "…" : `↩ ${revertLabel}`}
        </button>
      )}
    </div>
  );
}
