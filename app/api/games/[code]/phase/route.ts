import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { canAdvancePhase, canRevertPhase } from "@/lib/game-logic";
import {
  getGameByCode,
  getRawGameByCode,
  isHost,
  jsonError,
} from "@/lib/game-service";
import { getParticipantId } from "@/lib/session";

type Params = { params: Promise<{ code: string }> };

export async function POST(_request: NextRequest, { params }: Params) {
  const { code } = await params;
  const participantId = await getParticipantId(code);
  const game = await getRawGameByCode(code);
  if (!game) return jsonError("Spiel nicht gefunden.", 404);
  if (!isHost(game, participantId)) {
    return jsonError("Nur der Host kann die Phase wechseln.", 403);
  }

  const nextPhase = canAdvancePhase(game.phase);
  if (!nextPhase) {
    return jsonError("Keine weitere Phase verfügbar.");
  }

  if (game.phase === "lobby" && game.participants.length < 1) {
    return jsonError("Mindestens ein Teilnehmer nötig.");
  }

  await db.game.update({
    where: { id: game.id },
    data: { phase: nextPhase },
  });

  const updated = await getGameByCode(code, participantId);
  return Response.json({ game: updated });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { code } = await params;
  const participantId = await getParticipantId(code);
  const game = await getRawGameByCode(code);
  if (!game) return jsonError("Spiel nicht gefunden.", 404);
  if (!isHost(game, participantId)) {
    return jsonError("Nur der Host kann Phasen zurücksetzen.", 403);
  }

  const prevPhase = canRevertPhase(game.phase);
  if (!prevPhase) {
    return jsonError("Keine vorherige Phase verfügbar.");
  }

  if (game.phase === "selecting") {
    await db.bingoPick.deleteMany({
      where: { participant: { gameId: game.id } },
    });
    await db.participant.updateMany({
      where: { gameId: game.id },
      data: { selectionComplete: false },
    });
  }

  if (game.phase === "playing") {
    await db.suggestion.updateMany({
      where: { gameId: game.id },
      data: { happenedAt: null },
    });
    await db.bingoPick.deleteMany({
      where: { participant: { gameId: game.id } },
    });
    await db.participant.updateMany({
      where: { gameId: game.id },
      data: { selectionComplete: false },
    });
  }

  if (game.phase === "finished") {
    await db.game.update({
      where: { id: game.id },
      data: { winnerParticipantId: null, phase: "playing" },
    });
    const updated = await getGameByCode(code, participantId);
    return Response.json({ game: updated });
  }

  await db.game.update({
    where: { id: game.id },
    data: { phase: prevPhase, winnerParticipantId: null },
  });

  const updated = await getGameByCode(code, participantId);
  return Response.json({ game: updated });
}
