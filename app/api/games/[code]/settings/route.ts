import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  MAX_BINGO_TARGET,
  MIN_BINGO_TARGET,
} from "@/lib/game-logic";
import {
  getGameByCode,
  getRawGameByCode,
  isHost,
  jsonError,
} from "@/lib/game-service";
import { getParticipantId } from "@/lib/session";

type Params = { params: Promise<{ code: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { code } = await params;
  const participantId = await getParticipantId(code);
  const game = await getRawGameByCode(code);

  if (!game) return jsonError("Spiel nicht gefunden.", 404);
  if (!isHost(game, participantId)) {
    return jsonError("Nur der Host kann die Bingo-Regeln festlegen.", 403);
  }

  if (game.phase !== "lobby" && game.phase !== "suggesting") {
    return jsonError("Bingo-Ziel nur vor der Auswahlphase änderbar.");
  }

  const body = await request.json();
  const bingoTarget = Number(body.bingoTarget);

  if (
    !Number.isInteger(bingoTarget) ||
    bingoTarget < MIN_BINGO_TARGET ||
    bingoTarget > MAX_BINGO_TARGET
  ) {
    return jsonError(
      `Bingo-Ziel muss zwischen ${MIN_BINGO_TARGET} und ${MAX_BINGO_TARGET} liegen.`
    );
  }

  await db.game.update({
    where: { id: game.id },
    data: { bingoTarget },
  });

  const updated = await getGameByCode(code, participantId);
  return Response.json({ game: updated });
}
