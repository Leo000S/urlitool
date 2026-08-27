import { cookies } from "next/headers";

const COOKIE_PREFIX = "urlitool_participant_";

export async function getParticipantId(
  gameCode: string
): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(`${COOKIE_PREFIX}${gameCode.toUpperCase()}`)?.value ?? null;
}

export function participantCookieName(gameCode: string): string {
  return `${COOKIE_PREFIX}${gameCode.toUpperCase()}`;
}

export const PARTICIPANT_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
