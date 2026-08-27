"use client";

import { MAX_BINGO_TARGET, MIN_BINGO_TARGET } from "@/lib/game-logic";

export function HostBingoSettings({
  bingoTarget,
  suggestionCount,
  onSave,
  loading,
}: {
  bingoTarget: number;
  suggestionCount?: number;
  onSave: (target: number) => Promise<void>;
  loading?: boolean;
}) {
  const options = Array.from(
    { length: MAX_BINGO_TARGET - MIN_BINGO_TARGET + 1 },
    (_, i) => MIN_BINGO_TARGET + i
  );

  return (
    <div className="card-italy space-y-3 border-[var(--sea)]/30 p-4">
      <div>
        <p className="text-sm font-medium text-[var(--sea)]">Host — Bingo-Regeln</p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Wie viele Tipps jeder wählt und einlösen muss, um zu gewinnen.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {options.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onSave(n)}
            disabled={loading || n === bingoTarget}
            className={`min-w-[3rem] rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
              n === bingoTarget
                ? "bg-[var(--sea)] text-white"
                : "border border-[var(--card-border)] bg-[var(--background)] text-[var(--muted)] hover:border-[var(--sea)]"
            }`}
          >
            {n}
          </button>
        ))}
      </div>

      <p className="text-center text-sm text-[var(--foreground)]">
        Aktuell: <strong>{bingoTarget}</strong> Tipps zum Bingo
      </p>

      {suggestionCount !== undefined && suggestionCount < bingoTarget && (
        <p className="rounded-lg bg-[var(--italy-red)]/10 px-3 py-2 text-center text-xs text-[var(--italy-red)]">
          Achtung: Nur {suggestionCount} Vorschläge — mindestens {bingoTarget} nötig!
        </p>
      )}
    </div>
  );
}
