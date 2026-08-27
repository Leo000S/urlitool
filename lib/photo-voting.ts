export const PHOTO_POINT_VALUES = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1] as const;

export type PhotoPointValue = (typeof PHOTO_POINT_VALUES)[number];

export type PhotoVoteAssignment = {
  photoId: string;
  points: PhotoPointValue;
};

export function validatePhotoVotes(
  assignments: PhotoVoteAssignment[],
  options: {
    ownPhotoIds: Set<string>;
    validPhotoIds: Set<string>;
  }
): string | null {
  if (assignments.length !== PHOTO_POINT_VALUES.length) {
    return `Bitte genau ${PHOTO_POINT_VALUES.length} Fotos bewerten (10 bis 1 Punkt).`;
  }

  const pointSet = new Set<number>();
  const photoSet = new Set<string>();

  for (const { photoId, points } of assignments) {
    if (!options.validPhotoIds.has(photoId)) {
      return "Ungültiges Foto ausgewählt.";
    }
    if (options.ownPhotoIds.has(photoId)) {
      return "Du kannst deine eigenen Fotos nicht bewerten.";
    }
    if (!PHOTO_POINT_VALUES.includes(points as PhotoPointValue)) {
      return "Ungültige Punktzahl.";
    }
    if (pointSet.has(points)) {
      return "Jede Punktzahl darf nur einmal vergeben werden.";
    }
    if (photoSet.has(photoId)) {
      return "Jedes Foto darf nur einmal bewertet werden.";
    }
    pointSet.add(points);
    photoSet.add(photoId);
  }

  for (const p of PHOTO_POINT_VALUES) {
    if (!pointSet.has(p)) {
      return "Alle Punktzahlen von 10 bis 1 müssen vergeben werden.";
    }
  }

  return null;
}
