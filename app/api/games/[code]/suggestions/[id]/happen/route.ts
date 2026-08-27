import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { canMarkHappened } from "@/lib/game-logic";
import {
  filterSuggestionsForParticipant,
  checkAndSetWinner,
  getGameByCode,
  getParticipantForGame,
  getRawGameByCode,
  isHost,
  jsonError,
} from "@/lib/game-service";
import { getParticipantId } from "@/lib/session";

type Params = { params: Promise<{ code: string; id: string }> };

export async function POST(_request: NextRequest, { params }: Params) {
  const { code, id } = await params;
  const participantId = await getParticipantId(code);
  const participant = await getParticipantForGame(code, participantId);

  if (!participant) {
    return jsonError("Du bist kein Teilnehmer dieses Spiels.", 403);
  }

  const game = await getRawGameByCode(code);
  if (!game) return jsonError("Spiel nicht gefunden.", 404);

  if (!canMarkHappened(game.phase)) {
    return jsonError("Vorschläge können jetzt nicht abgehakt werden.");
  }

  const visible = filterSuggestionsForParticipant(game.suggestions, participant.id);
  const suggestion = visible.find((s) => s.id === id);
  if (!suggestion) return jsonError("Vorschlag nicht gefunden.", 404);

  if (suggestion.happenedAt) {
    return jsonError("Vorschlag wurde bereits abgehakt.");
  }

  await db.suggestion.update({
    where: { id },
    data: { happenedAt: new Date() },
  });

  const winnerId = await checkAndSetWinner(game.id);
  const updated = await getGameByCode(code, participant.id);

  return Response.json({ game: updated, winnerId });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { code, id } = await params;
  const participantId = await getParticipantId(code);
  const game = await getRawGameByCode(code);
  if (!game) return jsonError("Spiel nicht gefunden.", 404);
  if (!isHost(game, participantId)) {
    return jsonError("Nur der Host kann Markierungen rückgängig machen.", 403);
  }

  const suggestion = game.suggestions.find((s) => s.id === id);
  if (!suggestion) return jsonError("Vorschlag nicht gefunden.", 404);

  if (!suggestion.happenedAt) {
    return jsonError("Vorschlag ist nicht als passiert markiert.");
  }

  await db.suggestion.update({
    where: { id },
    data: { happenedAt: null },
  });

  if (game.phase === "finished" || game.winnerParticipantId) {
    await db.game.update({
      where: { id: game.id },
      data: { phase: "playing", winnerParticipantId: null },
    });
  }

  const updated = await getGameByCode(code, participantId);
  return Response.json({ game: updated });
}
