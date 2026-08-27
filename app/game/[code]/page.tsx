"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import confetti from "canvas-confetti";
import { GameState } from "@/lib/game-service";
import { DEFAULT_PARTICIPANTS } from "@/lib/constants";
import { PhotoUpload, PhotoGallery, HostPhotoControls, PhotoVotingPanel } from "@/components/PhotoGallery";
import { ItalyStripe, PhaseBadge } from "@/components/PhaseBadge";
import { ParticipantList } from "@/components/ParticipantList";
import { PhaseControls } from "@/components/PhaseControls";
import { SuggestionForm, SuggestionList } from "@/components/SuggestionList";
import { HostBingoSettings } from "@/components/HostBingoSettings";
import { SelectionGrid, BingoCard } from "@/components/BingoCard";

async function fetchGame(code: string): Promise<GameState> {
  const res = await fetch(`/api/games/${code}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Spiel nicht gefunden");
  return data.game;
}

export default function GamePage() {
  const params = useParams();
  const code = (params.code as string).toUpperCase();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"bingo" | "photos">("bingo");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [needsJoin, setNeedsJoin] = useState(false);
  const [joinName, setJoinName] = useState("");
  const [confettiShown, setConfettiShown] = useState(false);

  const { data: game, isLoading, isError } = useQuery({
    queryKey: ["game", code],
    queryFn: () => fetchGame(code),
    refetchInterval: 3000,
    enabled: !!participantId,
  });

  useEffect(() => {
    async function loadMe() {
      const res = await fetch(`/api/games/${code}/me`);
      if (res.ok) {
        const data = await res.json();
        setParticipantId(data.participant.id);
        setNeedsJoin(false);
        localStorage.setItem(`urlitool_pid_${code}`, data.participant.id);
        localStorage.setItem(`urlitool_name_${code}`, data.participant.name);
      } else {
        const stored = localStorage.getItem(`urlitool_pid_${code}`);
        if (stored) setParticipantId(stored);
        else setNeedsJoin(true);
      }
    }
    loadMe();
  }, [code]);

  const me = useMemo(
    () => game?.participants.find((p) => p.id === participantId) ?? null,
    [game, participantId]
  );

  const isHost = game?.isHost ?? false;
  const allSelected = game?.participants.every((p) => p.selectionComplete) ?? false;
  const winner = game?.participants.find((p) => p.id === game?.winnerParticipantId);
  const photosRevealed = !!game?.photosRevealedAt;

  useEffect(() => {
    if (game?.phase === "finished" && !confettiShown) {
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
      setConfettiShown(true);
    }
  }, [game?.phase, confettiShown]);

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["game", code] });
  }, [queryClient, code]);

  async function advancePhase() {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/games/${code}/phase`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler");
    } finally {
      setActionLoading(false);
    }
  }

  async function revertPhase() {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/games/${code}/phase`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (game?.phase === "finished") setConfettiShown(false);
      invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler");
    } finally {
      setActionLoading(false);
    }
  }

  async function submitSuggestion(text: string, hiddenFromIds: string[]) {
    setError("");
    const res = await fetch(`/api/games/${code}/suggestions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, hiddenFromParticipantIds: hiddenFromIds }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    invalidate();
  }

  async function submitPicks() {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/games/${code}/picks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suggestionIds: Array.from(selectedIds) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler");
    } finally {
      setActionLoading(false);
    }
  }

  async function markHappened(id: string) {
    setError("");
    const res = await fetch(`/api/games/${code}/suggestions/${id}/happen`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    invalidate();
  }

  async function unmarkHappened(id: string) {
    setError("");
    const res = await fetch(`/api/games/${code}/suggestions/${id}/happen`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    if (game?.phase === "finished") setConfettiShown(false);
    invalidate();
  }

  async function updateBingoTarget(target: number) {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/games/${code}/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bingoTarget: target }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler");
    } finally {
      setActionLoading(false);
    }
  }

  async function uploadPhoto(file: File, caption: string) {
    setError("");
    const formData = new FormData();
    formData.append("file", file);
    if (caption) formData.append("caption", caption);
    const res = await fetch(`/api/games/${code}/photos`, {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    invalidate();
  }

  async function revealPhotos() {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/games/${code}/photos/reveal`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler");
    } finally {
      setActionLoading(false);
    }
  }

  async function hidePhotos() {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/games/${code}/photos/reveal`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler");
    } finally {
      setActionLoading(false);
    }
  }

  async function deletePhoto(photoId: string) {
    setError("");
    const res = await fetch(`/api/games/${code}/photos/${photoId}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    invalidate();
  }

  async function toggleVoting(open: boolean) {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/games/${code}/photos/voting`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ open }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler");
    } finally {
      setActionLoading(false);
    }
  }

  async function submitPhotoVotes(assignments: { photoId: string; points: number }[]) {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/games/${code}/photos/votes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignments }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler");
    } finally {
      setActionLoading(false);
    }
  }

  function togglePick(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (next.size < (game?.bingoTarget ?? 5)) {
        next.add(id);
      }
      return next;
    });
  }

  useEffect(() => {
    if (participantId) {
      localStorage.setItem(`urlitool_pid_${code}`, participantId);
    }
  }, [participantId, code]);

  async function handleRejoin(e: React.FormEvent) {
    e.preventDefault();
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/games/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: joinName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setParticipantId(data.participantId);
      setNeedsJoin(false);
      localStorage.setItem(`urlitool_pid_${code}`, data.participantId);
      localStorage.setItem(`urlitool_name_${code}`, joinName.trim());
      invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler");
    } finally {
      setActionLoading(false);
    }
  }

  if (!participantId && needsJoin) {
    return (
      <main className="mx-auto min-h-dvh max-w-lg px-4 py-6">
        <header className="mb-6 text-center">
          <p className="text-sm text-[var(--muted)]">Spielcode</p>
          <p className="text-2xl font-bold tracking-widest text-amber-400">{code}</p>
        </header>
        <form onSubmit={handleRejoin} className="space-y-3 rounded-xl border border-amber-500/50 bg-amber-500/10 p-4">
          <p className="text-sm">Wer bist du?</p>
          <select
            value={joinName}
            onChange={(e) => setJoinName(e.target.value)}
            required
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card)] px-3 py-2 outline-none"
          >
            <option value="">Name wählen</option>
            {DEFAULT_PARTICIPANTS.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <button
            type="submit"
            disabled={actionLoading}
            className="w-full rounded-lg bg-amber-500 py-2 font-semibold text-black disabled:opacity-50"
          >
            Anmelden
          </button>
        </form>
        {error && <p className="mt-4 text-center text-sm text-red-400">{error}</p>}
      </main>
    );
  }

  if (isLoading || !game) {
    return (
      <main className="flex min-h-dvh items-center justify-center">
        <p className="text-[var(--muted)]">Laden…</p>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4">
        <p className="text-red-400">Spiel nicht gefunden.</p>
        <Link href="/" className="text-amber-400 underline">
          Zur Startseite
        </Link>
      </main>
    );
  }

  const myPicks = me?.bingoPicks ?? [];
  const myPhotoCount = me?._count.photos ?? 0;
  const showPhotoTab = game.phase === "playing" || game.phase === "finished";

  const photoWinner = photosRevealed && game.photoVotingOpen
    ? [...game.photos].sort((a, b) => (b.voteCount ?? 0) - (a.voteCount ?? 0))[0]
    : null;

  return (
    <main className="mx-auto min-h-dvh max-w-lg px-4 py-6">
      <header className="mb-6 text-center">
        <ItalyStripe />
        <p className="font-display text-sm text-[var(--muted)]">Codice di gioco</p>
        <p className="font-display text-3xl font-bold tracking-widest text-[var(--accent)]">{code}</p>
        <div className="mt-2 flex items-center justify-center gap-2">
          <PhaseBadge phase={game.phase} />
          {isHost && (
            <span className="badge-host rounded-full px-2 py-0.5 text-xs">
              Host
            </span>
          )}
        </div>
      </header>

      {error && (
        <p className="mb-4 rounded-lg bg-red-500/20 px-4 py-2 text-center text-sm text-red-300">
          {error}
        </p>
      )}

      {game.phase === "finished" && winner && (
        <div className="card-italy mb-6 border-[var(--accent)]/40 bg-[var(--accent)]/8 p-4 text-center">
          <p className="font-display text-lg font-bold text-[var(--accent)]">Bingo!</p>
          <p className="mt-1">{winner.name} ha vinto!</p>
        </div>
      )}

      {game.phase === "lobby" && (
        <section className="space-y-4">
          {isHost && (
            <HostBingoSettings
              bingoTarget={game.bingoTarget}
              onSave={updateBingoTarget}
              loading={actionLoading}
            />
          )}
          {!isHost && (
            <p className="card-italy p-3 text-center text-sm text-[var(--muted)]">
              Bingo-Ziel: <strong>{game.bingoTarget}</strong> Tipps müssen eintreffen
            </p>
          )}
          <h2 className="text-lg font-semibold">Teilnehmer</h2>
          <ParticipantList
            participants={game.participants}
            hostId={game.hostParticipantId}
            currentId={participantId}
          />
          <PhaseControls
            phase={game.phase}
            isHost={isHost}
            onAdvance={advancePhase}
            onRevert={revertPhase}
            loading={actionLoading}
          />
        </section>
      )}

      {game.phase === "suggesting" && participantId && (
        <section className="space-y-4">
          {isHost && (
            <HostBingoSettings
              bingoTarget={game.bingoTarget}
              suggestionCount={game.suggestions.length}
              onSave={updateBingoTarget}
              loading={actionLoading}
            />
          )}
          {!isHost && (
            <p className="card-italy p-3 text-center text-sm text-[var(--muted)]">
              Bingo-Ziel: <strong>{game.bingoTarget}</strong> Tipps —{" "}
              {game.suggestions.length} Vorschläge bisher
            </p>
          )}
          <h2 className="text-lg font-semibold">Vorschläge einreichen</h2>
          <SuggestionForm
            participants={game.participants}
            currentParticipantId={participantId}
            existingSuggestions={game.suggestions}
            onSubmit={submitSuggestion}
          />
          <div>
            <h3 className="mb-2 text-sm font-medium text-[var(--muted)]">Deine sichtbaren Vorschläge</h3>
            <SuggestionList suggestions={game.suggestions} />
          </div>
          <PhaseControls
            phase={game.phase}
            isHost={isHost}
            onAdvance={advancePhase}
            onRevert={revertPhase}
            loading={actionLoading}
          />
        </section>
      )}

      {game.phase === "selecting" && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">
            Wähle deine {game.bingoTarget} Bingo-Felder
          </h2>
          {me?.selectionComplete ? (
            <>
              <p className="text-center text-green-400">Auswahl abgeschlossen ✓</p>
              <BingoCard picks={myPicks} />
            </>
          ) : (
            <SelectionGrid
              suggestions={game.suggestions}
              selectedIds={selectedIds}
              onToggle={togglePick}
              onSubmit={submitPicks}
              loading={actionLoading}
              bingoTarget={game.bingoTarget}
            />
          )}
          <p className="text-center text-sm text-[var(--muted)]">
            {game.participants.filter((p) => p.selectionComplete).length}/
            {game.participants.length} haben gewählt
          </p>
          <PhaseControls
            phase={game.phase}
            isHost={isHost}
            onAdvance={advancePhase}
            onRevert={revertPhase}
            loading={actionLoading}
            allSelected={allSelected}
          />
        </section>
      )}

      {(game.phase === "playing" || game.phase === "finished") && (
        <>
          {showPhotoTab && (
            <div className="card-italy mb-4 flex p-1">
              <button
                onClick={() => setTab("bingo")}
                className={`flex-1 rounded-full py-2 text-sm font-medium ${
                  tab === "bingo" ? "bg-[var(--sea)] text-white" : "text-[var(--muted)]"
                }`}
              >
                Bingo
              </button>
              <button
                onClick={() => setTab("photos")}
                className={`flex-1 rounded-full py-2 text-sm font-medium ${
                  tab === "photos" ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"
                }`}
              >
                Foto
              </button>
            </div>
          )}

          {tab === "bingo" && (
            <section className="space-y-6">
              {isHost && (
                <PhaseControls
                  phase={game.phase}
                  isHost={isHost}
                  onAdvance={advancePhase}
                  onRevert={revertPhase}
                  loading={actionLoading}
                />
              )}
              <div>
                <h2 className="mb-3 text-lg font-semibold">Mein Bingo-Feld</h2>
                <BingoCard picks={myPicks} />
              </div>
              <div>
                <h2 className="mb-3 text-lg font-semibold">Alle Vorschläge</h2>
                <SuggestionList
                  suggestions={game.suggestions}
                  canMark={game.phase === "playing"}
                  onMarkHappened={markHappened}
                  isHost={isHost}
                  onUnmarkHappened={unmarkHappened}
                />
              </div>
            </section>
          )}

          {tab === "photos" && showPhotoTab && (
            <section className="space-y-4">
              <h2 className="font-display text-lg font-semibold">Galleria Fotografica</h2>

              {isHost && (
                <HostPhotoControls
                  photosRevealed={photosRevealed}
                  photoVotingOpen={game.photoVotingOpen}
                  onReveal={revealPhotos}
                  onHideReveal={hidePhotos}
                  onToggleVoting={toggleVoting}
                  loading={actionLoading}
                />
              )}

              {!photosRevealed && !isHost && (
                <p className="card-italy p-3 text-center text-sm text-[var(--muted)]">
                  Deine Fotos sind privat. Am Ende gibt Leo sie frei.
                </p>
              )}

              {photosRevealed && photoWinner && (photoWinner.voteCount ?? 0) > 0 && (
                <div className="card-italy border-[var(--italy-green)]/30 bg-[var(--sea-light)] p-3 text-center text-sm">
                  In testa: <strong>{photoWinner.author.name}</strong> ({photoWinner.voteCount} Pkt)
                </div>
              )}

              {game.photoVotingOpen && photosRevealed && participantId && (
                <PhotoVotingPanel
                  photos={game.photos}
                  currentParticipantId={participantId}
                  onSubmit={submitPhotoVotes}
                  loading={actionLoading}
                />
              )}

              <PhotoUpload currentCount={myPhotoCount} onUpload={uploadPhoto} />
              <PhotoGallery
                photos={game.photos}
                photosRevealed={photosRevealed}
                currentParticipantId={participantId}
                onDelete={deletePhoto}
                canDelete={!game.photoVotingOpen}
              />
            </section>
          )}
        </>
      )}

      <footer className="mt-8 text-center">
        <Link href="/" className="text-sm text-[var(--muted)] underline">
          Startseite
        </Link>
      </footer>
    </main>
  );
}
