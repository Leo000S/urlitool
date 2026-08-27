import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  canUploadPhotos,
  MAX_PHOTOS_PER_PARTICIPANT,
} from "@/lib/game-logic";
import {
  getGameByCode,
  getParticipantForGame,
  jsonError,
} from "@/lib/game-service";
import { getParticipantId } from "@/lib/session";
import { uploadPhoto } from "@/lib/storage";

type Params = { params: Promise<{ code: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { code } = await params;
  const participantId = await getParticipantId(code);
  const participant = await getParticipantForGame(code, participantId);

  if (!participant) {
    return jsonError("Du bist kein Teilnehmer dieses Spiels.", 403);
  }

  const game = await getGameByCode(code, participantId);
  if (!game) return jsonError("Spiel nicht gefunden.", 404);

  if (!canUploadPhotos(game.phase)) {
    return jsonError("Fotos können erst während des Urlaubs hochgeladen werden.");
  }

  const photoCount = await db.photo.count({
    where: { authorId: participant.id },
  });

  if (photoCount >= MAX_PHOTOS_PER_PARTICIPANT) {
    return jsonError(`Maximal ${MAX_PHOTOS_PER_PARTICIPANT} Fotos pro Person.`);
  }

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const caption = (formData.get("caption") as string)?.trim() || null;

  if (!file) {
    return jsonError("Keine Datei ausgewählt.");
  }

  try {
    const storageUrl = await uploadPhoto(code, file);

    const photo = await db.photo.create({
      data: {
        gameId: game.id,
        authorId: participant.id,
        storageUrl,
        caption,
      },
      include: { author: true, votes: true },
    });

    return Response.json({ photo });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload fehlgeschlagen.";
    return jsonError(message, 500);
  }
}
