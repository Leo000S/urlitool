import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  getGameByCode,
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
    return jsonError("Nur der Host kann die Abstimmung steuern.", 403);
  }

  if (!game.photosRevealedAt) {
    return jsonError("Bitte zuerst alle Fotos freigeben.");
  }

  const body = await _request.json().catch(() => ({}));
  const open = body.open !== false;

  await db.game.update({
    where: { id: game.id },
    data: { photoVotingOpen: open },
  });

  const updated = await getGameByCode(code, participantId);
  return Response.json({ game: updated });
}
