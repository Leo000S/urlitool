import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { canUploadPhotos } from "@/lib/game-logic";
import {
  getGameByCode,
  getParticipantForGame,
  getRawGameByCode,
  isHost,
  jsonError,
} from "@/lib/game-service";
import { getParticipantId } from "@/lib/session";
import { deleteStoredPhoto } from "@/lib/storage";

type Params = { params: Promise<{ code: string; id: string }> };

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { code, id } = await params;
  const participantId = await getParticipantId(code);
  const participant = await getParticipantForGame(code, participantId);

  if (!participant) {
    return jsonError("Du bist kein Teilnehmer dieses Spiels.", 403);
  }

  const game = await getRawGameByCode(code);
  if (!game) return jsonError("Spiel nicht gefunden.", 404);

  if (!canUploadPhotos(game.phase)) {
    return jsonError("Fotos können jetzt nicht gelöscht werden.");
  }

  const photo = await db.photo.findFirst({
    where: { id, gameId: game.id },
  });

  if (!photo) return jsonError("Foto nicht gefunden.", 404);

  const isOwner = photo.authorId === participant.id;
  const host = isHost(game, participantId);

  if (!isOwner && !host) {
    return jsonError("Du kannst nur eigene Fotos löschen.", 403);
  }

  if (game.photoVotingOpen && !host) {
    return jsonError("Während der Abstimmung können Fotos nicht gelöscht werden.");
  }

  await db.photo.delete({ where: { id } });
  await deleteStoredPhoto(photo.storageUrl);

  const updated = await getGameByCode(code, participant.id);
  return Response.json({ game: updated });
}
