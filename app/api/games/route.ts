import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { DEFAULT_PARTICIPANTS, GAME_CODE, HOST_NAME } from "@/lib/constants";
import { getCurrentGame, jsonError } from "@/lib/game-service";
import { participantCookieName, PARTICIPANT_COOKIE_MAX_AGE } from "@/lib/session";

export async function GET() {
  const game = await getCurrentGame();
  if (!game) {
    return Response.json({ exists: false, code: GAME_CODE });
  }
  return Response.json({
    exists: true,
    code: game.code,
    phase: game.phase,
    participants: game.participants.map((p) => ({
      id: p.id,
      name: p.name,
      joinedAt: p.joinedAt,
    })),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = (body.name as string)?.trim();

    if (name !== HOST_NAME) {
      return jsonError(`Nur ${HOST_NAME} kann das Spiel starten.`);
    }

    const existing = await getCurrentGame();
    if (existing) {
      const host = existing.participants.find((p) => p.name === HOST_NAME);
      if (!host) {
        return jsonError("Spiel existiert, aber Host fehlt.", 500);
      }
      const response = Response.json({
        code: existing.code,
        participantId: host.id,
        alreadyExists: true,
      });
      response.headers.set(
        "Set-Cookie",
        `${participantCookieName(existing.code)}=${host.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PARTICIPANT_COOKIE_MAX_AGE}`
      );
      return response;
    }

    const game = await db.game.create({
      data: {
        code: GAME_CODE,
        participants: {
          create: DEFAULT_PARTICIPANTS.map((participantName) => ({
            name: participantName,
            joinedAt: participantName === HOST_NAME ? new Date() : null,
          })),
        },
      },
      include: { participants: true },
    });

    const host = game.participants.find((p) => p.name === HOST_NAME);
    if (!host) {
      return jsonError("Host konnte nicht gesetzt werden.", 500);
    }

    await db.game.update({
      where: { id: game.id },
      data: { hostParticipantId: host.id },
    });

    const response = Response.json({
      code: game.code,
      participantId: host.id,
      alreadyExists: false,
    });

    response.headers.set(
      "Set-Cookie",
      `${participantCookieName(game.code)}=${host.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${PARTICIPANT_COOKIE_MAX_AGE}`
    );

    return response;
  } catch {
    return jsonError("Spiel konnte nicht erstellt werden.", 500);
  }
}
