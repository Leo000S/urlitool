"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_PARTICIPANTS, GAME_CODE, HOST_NAME } from "@/lib/constants";
import { ItalyStripe } from "@/components/PhaseBadge";

type PublicParticipant = { id: string; name: string; joinedAt: string | null };

export default function HomePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingGame, setLoadingGame] = useState(true);
  const [error, setError] = useState("");
  const [gameExists, setGameExists] = useState(false);
  const [participants, setParticipants] = useState<PublicParticipant[]>([]);

  useEffect(() => {
    async function loadGame() {
      setLoadingGame(true);
      try {
        const res = await fetch("/api/games");
        const data = await res.json();
        setGameExists(!!data.exists);
        if (data.participants) {
          setParticipants(data.participants);
        }
      } catch {
        setGameExists(false);
      } finally {
        setLoadingGame(false);
      }
    }
    loadGame();
  }, []);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`/api/games/${GAME_CODE}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Fehler");
      localStorage.setItem(`urlitool_pid_${GAME_CODE}`, data.participantId);
      localStorage.setItem(`urlitool_name_${GAME_CODE}`, name);
      router.push(`/game/${GAME_CODE}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Etwas ist schiefgelaufen");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: HOST_NAME }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Fehler");
      localStorage.setItem(`urlitool_pid_${GAME_CODE}`, data.participantId);
      localStorage.setItem(`urlitool_name_${GAME_CODE}`, HOST_NAME);
      router.push(`/game/${GAME_CODE}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Etwas ist schiefgelaufen");
    } finally {
      setLoading(false);
    }
  }

  const nameOptions =
    participants.length > 0
      ? participants.map((p) => p.name)
      : DEFAULT_PARTICIPANTS;

  if (loadingGame) {
    return (
      <main className="flex min-h-dvh items-center justify-center">
        <p className="text-[var(--muted)]">Caricamento…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-8">
      <div className="mb-8 text-center">
        <ItalyStripe />
        <h1 className="font-display text-4xl font-bold text-[var(--accent)]">
          Urlaubsbingo
        </h1>
        <p className="mt-1 font-display text-lg text-[var(--sea)]">Italia 🇮🇹</p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Wetten, Bingo &amp; Fotowettbewerb am Mittelmeer
        </p>
      </div>

      {!gameExists ? (
        <div className="space-y-4">
          <p className="card-italy p-4 text-center text-sm text-[var(--muted)]">
            Noch kein Spiel gestartet. Leo kann loslegen.
          </p>
          <button
            onClick={handleCreate}
            disabled={loading}
            className="btn-primary w-full py-3 disabled:opacity-50"
          >
            {loading ? "…" : "Spiel starten (Leo)"}
          </button>
        </div>
      ) : (
        <form onSubmit={handleJoin} className="space-y-4">
          <select
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="card-italy w-full px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--sea)]"
          >
            <option value="">Chi sei? — Wer bist du?</option>
            {nameOptions.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={loading || !name}
            className="btn-primary w-full py-3 disabled:opacity-50"
          >
            {loading ? "…" : "Andiamo!"}
          </button>
        </form>
      )}

      {error && (
        <p className="mt-4 text-center text-sm text-[var(--italy-red)]">{error}</p>
      )}
    </main>
  );
}
