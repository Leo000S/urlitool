"use client";

import { useState } from "react";

type Participant = { id: string; name: string };

export function SuggestionForm({
  participants,
  currentParticipantId,
  existingSuggestions,
  onSubmit,
}: {
  participants: Participant[];
  currentParticipantId: string;
  existingSuggestions: { text: string; author: { name: string } }[];
  onSubmit: (text: string, hiddenFromIds: string[]) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [hiddenFrom, setHiddenFrom] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  const others = participants.filter((p) => p.id !== currentParticipantId);

  function toggleHidden(id: string) {
    setHiddenFrom((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    try {
      await onSubmit(text.trim(), Array.from(hiddenFrom));
      setText("");
      setHiddenFrom(new Set());
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="z.B. Jonas bestellt noch einen Aperol"
          maxLength={200}
          className="card-italy w-full px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--sea)]"
        />

        {others.length > 0 && (
          <div className="card-italy p-3">
            <p className="mb-2 text-sm text-[var(--muted)]">
              Chi non deve vederla? — Wer darf das nicht sehen?
            </p>
            <div className="flex flex-wrap gap-2">
              {others.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleHidden(p.id)}
                  className={`rounded-full px-3 py-1.5 text-sm transition ${
                    hiddenFrom.has(p.id)
                      ? "bg-[var(--italy-red)]/15 text-[var(--italy-red)] ring-1 ring-[var(--italy-red)]"
                      : "bg-[var(--background)] text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || text.trim().length < 3}
          className="btn-primary w-full py-3 disabled:opacity-50"
        >
          {loading ? "…" : "Wette einreichen"}
        </button>
      </form>

      {existingSuggestions.length > 0 && (
        <div className="card-italy p-3">
          <p className="mb-2 text-sm font-medium text-[var(--muted)]">
            Già in lista ({existingSuggestions.length}):
          </p>
          <ul className="max-h-40 space-y-1 overflow-y-auto text-sm">
            {existingSuggestions.map((s, i) => (
              <li key={i} className="text-[var(--foreground)]/80">
                {s.text} <span className="text-[var(--muted)]">— {s.author.name}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

type Suggestion = {
  id: string;
  text: string;
  happenedAt: Date | string | null;
  author: { name: string };
};

export function SuggestionList({
  suggestions,
  onMarkHappened,
  onUnmarkHappened,
  canMark,
  isHost,
}: {
  suggestions: Suggestion[];
  onMarkHappened?: (id: string) => Promise<void>;
  onUnmarkHappened?: (id: string) => Promise<void>;
  canMark?: boolean;
  isHost?: boolean;
}) {
  if (suggestions.length === 0) {
    return (
      <p className="py-8 text-center text-[var(--muted)]">
        Ancora nessuna scommessa.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {suggestions.map((s) => (
        <li
          key={s.id}
          className={`flex items-start justify-between gap-3 rounded-xl px-4 py-3 ${
            s.happenedAt
              ? "border border-[var(--italy-green)]/40 bg-[var(--italy-green)]/8"
              : "card-italy"
          }`}
        >
          <div>
            <p className={s.happenedAt ? "line-through opacity-70" : ""}>{s.text}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">von {s.author.name}</p>
          </div>
          {canMark && !s.happenedAt && onMarkHappened && (
            <button
              onClick={() => onMarkHappened(s.id)}
              className="shrink-0 rounded-full bg-[var(--italy-green)] px-3 py-1.5 text-sm font-medium text-white"
            >
              ✓ Passiert
            </button>
          )}
          {s.happenedAt && isHost && onUnmarkHappened && (
            <button
              onClick={() => onUnmarkHappened(s.id)}
              className="shrink-0 rounded-full border border-[var(--italy-red)]/50 px-3 py-1.5 text-sm font-medium text-[var(--italy-red)]"
            >
              ↩ Rückgängig
            </button>
          )}
          {s.happenedAt && !isHost && (
            <span className="shrink-0 text-sm text-[var(--italy-green)]">✓</span>
          )}
        </li>
      ))}
    </ul>
  );
}
