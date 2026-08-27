import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { canSubmitSuggestions } from "@/lib/game-logic";
import {
  getParticipantForGame,
  getRawGameByCode,
  jsonError,
} from "@/lib/game-service";
import { getParticipantId } from "@/lib/session";

type Params = { params: Promise<{ code: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { code } = await params;
  const participantId = await getParticipantId(code);
  const participant = await getParticipantForGame(code, participantId);

  if (!participant) {
    return jsonError("Du bist kein Teilnehmer dieses Spiels.", 403);
  }

  const game = await getRawGameByCode(code);
  if (!game) return jsonError("Spiel nicht gefunden.", 404);

  if (!canSubmitSuggestions(game.phase)) {
    return jsonError("Vorschläge können jetzt nicht eingereicht werden.");
  }

  const body = await request.json();
  const text = (body.text as string)?.trim();
  const hiddenFromParticipantIds = (body.hiddenFromParticipantIds as string[]) ?? [];

  if (!text || text.length < 3 || text.length > 200) {
    return jsonError("Vorschlag muss 3–200 Zeichen lang sein.");
  }

  const validParticipantIds = new Set(game.participants.map((p) => p.id));
  const hiddenIds = hiddenFromParticipantIds.filter(
    (id) => validParticipantIds.has(id) && id !== participant.id
  );

  const suggestion = await db.suggestion.create({
    data: {
      gameId: game.id,
      authorId: participant.id,
      text,
      hiddenFrom: {
        create: hiddenIds.map((pid) => ({ participantId: pid })),
      },
    },
    include: { author: true, hiddenFrom: true },
  });

  return Response.json({ suggestion });
}
