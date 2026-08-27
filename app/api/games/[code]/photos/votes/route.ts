import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  getGameByCode,
  getParticipantForGame,
  getRawGameByCode,
  jsonError,
} from "@/lib/game-service";
import { validatePhotoVotes, PhotoVoteAssignment } from "@/lib/photo-voting";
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

  if (!game.photosRevealedAt) {
    return jsonError("Fotos wurden noch nicht freigegeben.");
  }

  if (!game.photoVotingOpen) {
    return jsonError("Abstimmung ist nicht geöffnet.");
  }

  const body = await request.json();
  const assignments = body.assignments as PhotoVoteAssignment[];

  if (!Array.isArray(assignments)) {
    return jsonError("Ungültige Abstimmung.");
  }

  const ownPhotoIds = new Set(
    game.photos.filter((p) => p.authorId === participant.id).map((p) => p.id)
  );
  const validPhotoIds = new Set(game.photos.map((p) => p.id));

  const validationError = validatePhotoVotes(assignments, {
    ownPhotoIds,
    validPhotoIds,
  });
  if (validationError) {
    return jsonError(validationError);
  }

  await db.$transaction([
    db.photoVote.deleteMany({ where: { voterId: participant.id } }),
    db.photoVote.createMany({
      data: assignments.map((a) => ({
        photoId: a.photoId,
        voterId: participant.id,
        points: a.points,
      })),
    }),
  ]);

  const updated = await getGameByCode(code, participant.id);
  return Response.json({ game: updated });
}
