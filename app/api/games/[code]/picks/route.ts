import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { canSelectPicks } from "@/lib/game-logic";
import {
  checkAllSelectionsComplete,
  filterSuggestionsForParticipant,
  getGameByCode,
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

  if (!canSelectPicks(game.phase)) {
    return jsonError("Auswahl ist gerade nicht möglich.");
  }

  if (participant.selectionComplete) {
    return jsonError("Du hast deine Auswahl bereits abgeschlossen.");
  }

  const body = await request.json();
  const suggestionIds = body.suggestionIds as string[];
  const target = game.bingoTarget;

  if (!Array.isArray(suggestionIds) || suggestionIds.length !== target) {
    return jsonError(`Bitte genau ${target} Vorschläge wählen.`);
  }

  const uniqueIds = new Set(suggestionIds);
  if (uniqueIds.size !== target) {
    return jsonError("Keine doppelten Auswahlen erlaubt.");
  }

  const visibleSuggestions = filterSuggestionsForParticipant(
    game.suggestions,
    participant.id
  );
  const validIds = new Set(visibleSuggestions.map((s) => s.id));
  for (const id of suggestionIds) {
    if (!validIds.has(id)) {
      return jsonError("Ungültiger Vorschlag ausgewählt.");
    }
  }

  await db.$transaction([
    db.bingoPick.deleteMany({ where: { participantId: participant.id } }),
    db.bingoPick.createMany({
      data: suggestionIds.map((suggestionId) => ({
        participantId: participant.id,
        suggestionId,
      })),
    }),
    db.participant.update({
      where: { id: participant.id },
      data: { selectionComplete: true },
    }),
  ]);

  await checkAllSelectionsComplete(game.id);
  const updated = await getGameByCode(code, participant.id);

  return Response.json({ game: updated });
}
