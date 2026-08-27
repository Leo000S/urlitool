import { NextRequest } from "next/server";
import { db } from "@/lib/db";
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
  const game = await getGameByCode(code, participantId);

  if (!game) return jsonError("Spiel nicht gefunden.", 404);
  if (!isHost(game, participantId)) {
    return jsonError("Nur der Host kann Fotos freigeben.", 403);
  }

  if (game.photosRevealedAt) {
    return jsonError("Fotos wurden bereits freigegeben.");
  }

  await db.game.update({
    where: { id: game.id },
    data: { photosRevealedAt: new Date() },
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
    return jsonError("Nur der Host kann die Freigabe zurücksetzen.", 403);
  }

  if (!game.photosRevealedAt) {
    return jsonError("Fotos sind noch nicht freigegeben.");
  }

  await db.photoVote.deleteMany({
    where: { photo: { gameId: game.id } },
  });

  await db.game.update({
    where: { id: game.id },
    data: { photosRevealedAt: null, photoVotingOpen: false },
  });

  const updated = await getGameByCode(code, participantId);
  return Response.json({ game: updated });
}
