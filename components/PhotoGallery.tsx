"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { MAX_PHOTOS_PER_PARTICIPANT } from "@/lib/game-logic";
import { PHOTO_POINT_VALUES } from "@/lib/photo-voting";

type Photo = {
  id: string;
  storageUrl: string;
  caption: string | null;
  author: { id: string; name: string };
  voteCount?: number;
  myPoints?: number;
};

function compressImage(file: File, maxWidth = 1200, quality = 0.75): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      let { width, height } = img;
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas nicht verfügbar"));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Komprimierung fehlgeschlagen"));
            return;
          }
          resolve(new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }));
        },
        "image/jpeg",
        quality
      );
    };
    img.onerror = () => reject(new Error("Bild konnte nicht geladen werden"));
    img.src = url;
  });
}

export function PhotoUpload({
  currentCount,
  onUpload,
}: {
  currentCount: number;
  onUpload: (file: File, caption: string) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [caption, setCaption] = useState("");
  const remaining = MAX_PHOTOS_PER_PARTICIPANT - currentCount;

  if (remaining <= 0) {
    return (
      <p className="text-center text-sm text-[var(--muted)]">
        Maximum {MAX_PHOTOS_PER_PARTICIPANT} Fotos erreicht.
      </p>
    );
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      const compressed = await compressImage(file);
      await onUpload(compressed, caption);
      setCaption("");
      if (inputRef.current) inputRef.current.value = "";
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card-italy space-y-3 p-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        onChange={handleFile}
        disabled={loading}
        className="hidden"
        id="photo-upload-input"
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={loading}
        className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[var(--sea)] bg-[var(--sea-light)] py-8 transition hover:border-[var(--accent)] hover:bg-[var(--accent)]/8 disabled:opacity-50"
      >
        <span className="text-4xl" aria-hidden>
          📷
        </span>
        <span className="font-display text-lg font-semibold text-[var(--sea)]">
          {loading ? "Wird hochgeladen…" : "Foto hochladen"}
        </span>
        <span className="text-sm text-[var(--muted)]">
          Noch {remaining} von {MAX_PHOTOS_PER_PARTICIPANT} — Kamera oder Galerie
        </span>
      </button>

      <input
        type="text"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        placeholder="Beschreibung (optional)"
        maxLength={100}
        className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 outline-none focus:border-[var(--sea)]"
      />
    </div>
  );
}

export function HostPhotoControls({
  photosRevealed,
  photoVotingOpen,
  onReveal,
  onHideReveal,
  onToggleVoting,
  loading,
}: {
  photosRevealed: boolean;
  photoVotingOpen: boolean;
  onReveal: () => Promise<void>;
  onHideReveal: () => Promise<void>;
  onToggleVoting: (open: boolean) => Promise<void>;
  loading?: boolean;
}) {
  return (
    <div className="card-italy space-y-2 border-[var(--accent)]/30 p-4">
      <p className="text-sm font-medium text-[var(--accent)]">Host — Leo</p>
      {!photosRevealed ? (
        <button
          onClick={onReveal}
          disabled={loading}
          className="btn-primary w-full py-2 disabled:opacity-50"
        >
          Alle Fotos freigeben
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-[var(--muted)]">Fotos sind für alle sichtbar.</p>
          {!photoVotingOpen ? (
            <>
              <button
                onClick={() => onToggleVoting(true)}
                disabled={loading}
                className="btn-primary w-full py-2 disabled:opacity-50"
              >
                Punktevergabe starten
              </button>
              <button
                onClick={onHideReveal}
                disabled={loading}
                className="w-full rounded-full border border-[var(--italy-red)]/50 py-2 text-sm font-medium text-[var(--italy-red)] disabled:opacity-50"
              >
                ↩ Freigabe rückgängig (wieder privat)
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onToggleVoting(false)}
                disabled={loading}
                className="w-full rounded-full border border-[var(--accent)] py-2 font-semibold text-[var(--accent)] disabled:opacity-50"
              >
                Punktevergabe beenden
              </button>
              <p className="text-center text-xs text-[var(--muted)]">
                Freigabe zurücksetzen erst nach Ende der Abstimmung.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function PhotoVotingPanel({
  photos,
  currentParticipantId,
  onSubmit,
  loading,
}: {
  photos: Photo[];
  currentParticipantId: string;
  onSubmit: (assignments: { photoId: string; points: number }[]) => Promise<void>;
  loading?: boolean;
}) {
  const votablePhotos = useMemo(
    () => photos.filter((p) => p.author.id !== currentParticipantId),
    [photos, currentParticipantId]
  );

  const initialAssignments = useMemo(() => {
    const map: Record<number, string> = {};
    for (const p of photos) {
      if (p.myPoints && p.myPoints > 0) {
        map[p.myPoints] = p.id;
      }
    }
    return map;
  }, [photos]);

  const [assignments, setAssignments] = useState<Record<number, string>>(initialAssignments);

  useEffect(() => {
    setAssignments(initialAssignments);
  }, [initialAssignments]);

  const usedPhotoIds = new Set(Object.values(assignments).filter(Boolean));
  const complete = PHOTO_POINT_VALUES.every((pts) => assignments[pts]);

  function setAssignment(points: number, photoId: string) {
    setAssignments((prev) => {
      const next = { ...prev };
      for (const [pts, id] of Object.entries(next)) {
        if (id === photoId) delete next[Number(pts)];
      }
      if (photoId) next[points] = photoId;
      else delete next[points];
      return next;
    });
  }

  async function handleSubmit() {
    if (!complete) return;
    const payload = PHOTO_POINT_VALUES.map((points) => ({
      photoId: assignments[points],
      points,
    }));
    await onSubmit(payload);
  }

  if (votablePhotos.length < PHOTO_POINT_VALUES.length) {
    return (
      <p className="rounded-xl bg-[var(--sea-light)] p-3 text-center text-sm text-[var(--sea)]">
        Mindestens {PHOTO_POINT_VALUES.length} Fotos von anderen nötig für die Wertung.
      </p>
    );
  }

  const hasExistingVote = photos.some((p) => (p.myPoints ?? 0) > 0);

  return (
    <div className="card-italy space-y-3 p-4">
      <div>
        <h3 className="font-display text-lg text-[var(--foreground)]">Punkte vergeben</h3>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Vergib 10, 9, 8 … 1 Punkt — je an ein anderes Foto. Der Rest bekommt 0.
        </p>
      </div>

      <div className="space-y-2">
        {PHOTO_POINT_VALUES.map((points) => (
          <div key={points} className="flex items-center gap-2">
            <span className="w-8 shrink-0 text-right font-bold text-[var(--accent)]">
              {points}
            </span>
            <select
              value={assignments[points] ?? ""}
              onChange={(e) => setAssignment(points, e.target.value)}
              className="flex-1 rounded-xl border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--sea)]"
            >
              <option value="">Foto wählen…</option>
              {votablePhotos.map((photo) => (
                <option
                  key={photo.id}
                  value={photo.id}
                  disabled={usedPhotoIds.has(photo.id) && assignments[points] !== photo.id}
                >
                  {photo.author.name}
                  {photo.caption ? ` — ${photo.caption}` : ""}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <button
        onClick={handleSubmit}
        disabled={!complete || loading}
        className="btn-primary w-full py-3 disabled:opacity-50"
      >
        {loading ? "…" : hasExistingVote ? "Stimme aktualisieren" : "Stimme abgeben"}
      </button>
    </div>
  );
}

export function PhotoGallery({
  photos,
  photosRevealed,
  currentParticipantId,
  onDelete,
  canDelete,
}: {
  photos: Photo[];
  photosRevealed: boolean;
  currentParticipantId?: string | null;
  onDelete?: (photoId: string) => Promise<void>;
  canDelete?: boolean;
}) {
  const [lightbox, setLightbox] = useState<Photo | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (photos.length === 0) {
    return (
      <p className="py-8 text-center text-[var(--muted)]">
        {photosRevealed ? "Noch keine Fotos." : "Du hast noch keine Fotos hochgeladen."}
      </p>
    );
  }

  const sorted = [...photos].sort((a, b) => (b.voteCount ?? 0) - (a.voteCount ?? 0));

  async function handleDelete(e: React.MouseEvent, photoId: string) {
    e.stopPropagation();
    if (!onDelete || !confirm("Foto wirklich löschen?")) return;
    setDeletingId(photoId);
    try {
      await onDelete(photoId);
      if (lightbox?.id === photoId) setLightbox(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {sorted.map((photo) => {
          const isOwn = photo.author.id === currentParticipantId;
          const showDelete = canDelete && isOwn && onDelete;

          return (
            <div
              key={photo.id}
              className="group relative aspect-square overflow-hidden rounded-xl border border-[var(--card-border)] shadow-sm"
            >
              <button
                onClick={() => setLightbox(photo)}
                className="relative h-full w-full"
              >
                <Image
                  src={photo.storageUrl}
                  alt={photo.caption || `Foto von ${photo.author.name}`}
                  fill
                  className="object-cover transition group-hover:scale-105"
                  sizes="(max-width: 640px) 50vw, 33vw"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-2">
                  <p className="truncate text-xs text-white">{photo.author.name}</p>
                  {(photo.voteCount ?? 0) > 0 && (
                    <p className="text-xs font-semibold text-[var(--accent)]">
                      {photo.voteCount} Pkt
                    </p>
                  )}
                  {(photo.myPoints ?? 0) > 0 && (
                    <p className="text-xs text-white/80">Deine: {photo.myPoints}</p>
                  )}
                </div>
              </button>
              {showDelete && (
                <button
                  type="button"
                  onClick={(e) => handleDelete(e, photo.id)}
                  disabled={deletingId === photo.id}
                  className="absolute top-2 right-2 rounded-full bg-[var(--italy-red)] px-2.5 py-1 text-xs font-medium text-white shadow-md disabled:opacity-50"
                  aria-label="Foto löschen"
                >
                  {deletingId === photo.id ? "…" : "✕"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-h-[90vh] max-w-lg" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightbox.storageUrl}
              alt={lightbox.caption || ""}
              className="max-h-[80vh] w-full rounded-xl object-contain"
            />
            <p className="mt-2 text-center text-sm text-white/80">
              {lightbox.author.name}
              {lightbox.caption && ` — ${lightbox.caption}`}
              {(lightbox.voteCount ?? 0) > 0 && ` — ${lightbox.voteCount} Punkte`}
            </p>
            {canDelete &&
              lightbox.author.id === currentParticipantId &&
              onDelete && (
                <button
                  onClick={(e) => handleDelete(e, lightbox.id)}
                  disabled={deletingId === lightbox.id}
                  className="mt-3 w-full rounded-full bg-[var(--italy-red)] py-2 text-sm font-medium text-white"
                >
                  Foto löschen
                </button>
              )}
            <button
              onClick={() => setLightbox(null)}
              className="absolute -top-2 -right-2 rounded-full bg-white/20 px-3 py-1 text-white"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
