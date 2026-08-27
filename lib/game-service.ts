import { GamePhase, Prisma } from "@prisma/client";
import { db } from "@/lib/db";

const gameInclude = {
  participants: {
    orderBy: { createdAt: "asc" as const },
    include: {
      bingoPicks: { include: { suggestion: { include: { hiddenFrom: true } } } },
      _count: { select: { photos: true } },
    },
  },
  suggestions: {
    orderBy: { createdAt: "asc" as const },
    include: {
      author: true,
      hiddenFrom: true,
    },
  },
  photos: {
    orderBy: { createdAt: "desc" as const },
    include: {
      author: true,
      votes: true,
    },
  },
} satisfies Prisma.GameInclude;

import { GAME_CODE } from "@/lib/constants";

export async function getCurrentGame() {
  return db.game.findFirst({
    where: { code: GAME_CODE },
    include: {
      participants: { orderBy: { createdAt: "asc" } },
    },
  });
}

export type RawGameState = Prisma.GameGetPayload<{ include: typeof gameInclude }>;

export type GameState = Omit<RawGameState, "suggestions" | "photos"> & {
  suggestions: RawGameState["suggestions"];
  photos: (RawGameState["photos"][number] & {
    voteCount: number;
    myPoints: number;
  })[];
  isHost: boolean;
};

function isSuggestionVisible(
  suggestion: { authorId: string; hiddenFrom: { participantId: string }[] },
  participantId: string | null
): boolean {
  if (!participantId) return false;
  if (suggestion.authorId === participantId) return true;
  return !suggestion.hiddenFrom.some((h) => h.participantId === participantId);
}

export function filterSuggestionsForParticipant<T extends { authorId: string; hiddenFrom: { participantId: string }[] }>(
  suggestions: T[],
  participantId: string | null
): T[] {
  if (!participantId) return [];
  return suggestions.filter((s) => isSuggestionVisible(s, participantId));
}

export async function getRawGameByCode(code: string): Promise<RawGameState | null> {
  return db.game.findUnique({
    where: { code: code.toUpperCase() },
    include: gameInclude,
  });
}

export function buildGameView(
  game: RawGameState,
  participantId: string | null
): GameState {
  const visibleSuggestions = filterSuggestionsForParticipant(
    game.suggestions,
    participantId
  );

  const photosRevealed = !!game.photosRevealedAt;
  const visiblePhotos = game.photos
    .filter(
      (p) =>
        photosRevealed || (participantId !== null && p.authorId === participantId)
    )
    .map((p) => ({
      ...p,
      voteCount: p.votes.reduce((sum, v) => sum + v.points, 0),
      myPoints: participantId
        ? (p.votes.find((v) => v.voterId === participantId)?.points ?? 0)
        : 0,
    }));

  const visibleSuggestionIds = new Set(visibleSuggestions.map((s) => s.id));

  const participants = game.participants.map((p) => ({
    ...p,
    bingoPicks: p.bingoPicks.filter((pick) =>
      visibleSuggestionIds.has(pick.suggestionId)
    ),
  }));

  return {
    ...game,
    participants,
    suggestions: visibleSuggestions,
    photos: visiblePhotos,
    isHost: !!participantId && game.hostParticipantId === participantId,
  };
}

export async function getGameByCode(
  code: string,
  participantId: string | null = null
): Promise<GameState | null> {
  const game = await getRawGameByCode(code);
  if (!game) return null;
  return buildGameView(game, participantId);
}

export async function checkAndSetWinner(gameId: string): Promise<string | null> {
  const game = await db.game.findUnique({
    where: { id: gameId },
    include: {
      participants: {
        where: { selectionComplete: true },
        include: {
          bingoPicks: { include: { suggestion: true } },
        },
      },
    },
  });

  if (!game || game.phase === "finished" || game.winnerParticipantId) {
    return game?.winnerParticipantId ?? null;
  }

  for (const participant of game.participants) {
    if (participant.bingoPicks.length !== game.bingoTarget) continue;
    const allHappened = participant.bingoPicks.every(
      (pick) => pick.suggestion.happenedAt !== null
    );
    if (allHappened) {
      await db.game.update({
        where: { id: gameId },
        data: { winnerParticipantId: participant.id, phase: "finished" },
      });
      return participant.id;
    }
  }

  return null;
}

export async function checkAllSelectionsComplete(gameId: string): Promise<boolean> {
  const game = await db.game.findUnique({
    where: { id: gameId },
    include: {
      participants: { include: { _count: { select: { bingoPicks: true } } } },
    },
  });

  if (!game || game.participants.length === 0) return false;

  const allComplete = game.participants.every(
    (p) => p.selectionComplete && p._count.bingoPicks === game.bingoTarget
  );

  if (allComplete && game.phase === "selecting") {
    await db.game.update({
      where: { id: gameId },
      data: { phase: "playing" },
    });
    return true;
  }

  return allComplete;
}

export function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

export async function getParticipantForGame(
  gameCode: string,
  participantId: string | null
) {
  if (!participantId) return null;
  return db.participant.findFirst({
    where: { id: participantId, game: { code: gameCode.toUpperCase() } },
  });
}

export function isHost(game: { hostParticipantId: string | null }, participantId: string | null): boolean {
  return !!participantId && game.hostParticipantId === participantId;
}

export type { GamePhase };
