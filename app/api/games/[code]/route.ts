import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { DEFAULT_PARTICIPANTS } from "@/lib/constants";
import { getGameByCode, getRawGameByCode, jsonError } from "@/lib/game-service";
import { getParticipantId, participantCookieName, PARTICIPANT_COOKIE_MAX_AGE } from "@/lib/session";

type Params = { params: Promise<{ code: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { code } = await params;
  const participantId = await getParticipantId(code);
  const game = await getGameByCode(code, participantId);

  if (!game) {
    return jsonError("Spiel nicht gefunden.", 404);
  }

  // Public info for join screen when not logged in
  if (!participantId) {
    const raw = await getRawGameByCode(code);
    return Response.json({
      game: {
        code: game.code,
        phase: game.phase,
        participants: raw?.participants.map((p) => ({
          id: p.id,
          name: p.name,
          joinedAt: p.joinedAt,
        })),
        photosRevealedAt: game.photosRevealedAt,
        photoVotingOpen: game.photoVotingOpen,
      },
    });
  }

  return Response.json({ game });
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { code } = await params;
    const body = await request.json();
    const name = (body.name as string)?.trim();

    if (!name) {
      return jsonError("Bitte einen Namen auswählen.");
    }

    const validName = DEFAULT_PARTICIPANTS.find(
      (n) => n.toLowerCase() === name.toLowerCase()
    );
    if (!validName) {
      return jsonError("Ungültiger Name. Bitte aus der Liste wählen.");
    }

    const game = await getRawGameByCode(code);
    if (!game) {
      return jsonError("Spiel nicht gefunden.", 404);
    }

    const existing = game.participants.find(
      (p) => p.name.toLowerCase() === validName.toLowerCase()
    );
    if (!existing) {
      return jsonError("Teilnehmer nicht gefunden.");
    }

    // Mark as joined on first login
    if (!existing.joinedAt) {
      await db.participant.update({
        where: { id: existing.id },
        data: { joinedAt: new Date() },
      });
    }

    const response = Response.json({
      participantId: existing.id,
      code: game.code,
    });

    response.headers.set(
      "Set-Cookie",
      `${participantCookieName(game.code)}=${existing.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PARTICIPANT_COOKIE_MAX_AGE}`
    );

    return response;
  } catch {
    return jsonError("Beitritt fehlgeschlagen.", 500);
  }
}
