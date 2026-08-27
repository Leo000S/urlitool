type Participant = {
  id: string;
  name: string;
  selectionComplete: boolean;
  joinedAt?: Date | string | null;
};

export function ParticipantList({
  participants,
  hostId,
  currentId,
}: {
  participants: Participant[];
  hostId: string | null;
  currentId: string | null;
}) {
  return (
    <ul className="space-y-2">
      {participants.map((p) => (
        <li
          key={p.id}
          className="card-italy flex items-center justify-between px-4 py-3"
        >
          <span className="font-medium">
            {p.name}
            {p.id === currentId && (
              <span className="ml-2 text-sm text-[var(--muted)]">(Tu — Du)</span>
            )}
          </span>
          <span className="text-sm text-[var(--muted)]">
            {p.id === hostId
              ? "Host"
              : p.joinedAt
                ? p.selectionComplete
                  ? "✓ Pronto"
                  : "Online"
                : "—"}
          </span>
        </li>
      ))}
    </ul>
  );
}
