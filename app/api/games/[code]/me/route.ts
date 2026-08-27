import { getGameByCode, getParticipantForGame, jsonError } from "@/lib/game-service";
import { getParticipantId } from "@/lib/session";

type Params = { params: Promise<{ code: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { code } = await params;
  const participantId = await getParticipantId(code);
  const participant = await getParticipantForGame(code, participantId);

  if (!participant) {
    return jsonError("Nicht angemeldet.", 401);
  }

  const game = await getGameByCode(code, participantId);
  if (!game) return jsonError("Spiel nicht gefunden.", 404);

  return Response.json({
    participant: {
      id: participant.id,
      name: participant.name,
      isHost: game.hostParticipantId === participant.id,
    },
  });
}
