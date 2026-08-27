"use client";

export function SelectionGrid({
  suggestions,
  selectedIds,
  onToggle,
  onSubmit,
  loading,
  bingoTarget,
}: {
  suggestions: { id: string; text: string; author: { name: string } }[];
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onSubmit: () => Promise<void>;
  loading?: boolean;
  bingoTarget: number;
}) {
  const count = selectedIds.size;
  const canSubmit = count === bingoTarget;

  return (
    <div className="space-y-4">
      <p className="text-center font-display text-lg font-semibold text-[var(--accent)]">
        {count}/{bingoTarget} gewählt
      </p>
      <div className="grid gap-2">
        {suggestions.map((s) => {
          const selected = selectedIds.has(s.id);
          return (
            <button
              key={s.id}
              onClick={() => onToggle(s.id)}
              className={`rounded-xl px-4 py-3 text-left transition ${
                selected
                  ? "border-2 border-[var(--accent)] bg-[var(--accent)]/10 shadow-sm"
                  : "card-italy hover:border-[var(--sea)]"
              }`}
            >
              <p>{s.text}</p>
              <p className="mt-1 text-xs text-[var(--muted)]">von {s.author.name}</p>
            </button>
          );
        })}
      </div>
      <button
        onClick={onSubmit}
        disabled={!canSubmit || loading}
        className="btn-primary w-full py-3 disabled:opacity-50"
      >
        {loading ? "…" : "Cartella confermare"}
      </button>
    </div>
  );
}

type Pick = {
  suggestion: {
    id: string;
    text: string;
    happenedAt: Date | string | null;
  };
};

export function BingoCard({ picks }: { picks: Pick[] }) {
  if (picks.length === 0) {
    return (
      <p className="text-center text-[var(--muted)]">Nessuna cartella ancora.</p>
    );
  }

  return (
    <div className="grid gap-2">
      {picks.map((pick) => {
        const happened = !!pick.suggestion.happenedAt;
        return (
          <div
            key={pick.suggestion.id}
            className={`rounded-xl px-4 py-4 text-center font-medium ${
              happened
                ? "border-2 border-[var(--italy-green)] bg-[var(--italy-green)]/10 text-[var(--italy-green)]"
                : "card-italy"
            }`}
          >
            {happened && <span className="mr-2">✓</span>}
            {pick.suggestion.text}
          </div>
        );
      })}
    </div>
  );
}
