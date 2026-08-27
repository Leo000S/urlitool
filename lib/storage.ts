import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";

let supabase: SupabaseClient | null = null;

function getSupabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) return null;
  if (!supabase) {
    supabase = createClient(url, key);
  }
  return supabase;
}

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export async function uploadPhoto(
  gameCode: string,
  file: File
): Promise<string> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Nur JPEG, PNG oder WebP erlaubt.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Datei zu groß (max. 5 MB).");
  }

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const filename = `${uuidv4()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const client = getSupabase();
  if (client) {
    const storagePath = `games/${gameCode.toUpperCase()}/${filename}`;
    const { error } = await client.storage
      .from("photos")
      .upload(storagePath, buffer, { contentType: file.type, upsert: false });
    if (error) throw new Error(error.message);
    const { data } = client.storage.from("photos").getPublicUrl(storagePath);
    return data.publicUrl;
  }

  // Local fallback for development
  const uploadDir = path.join(process.cwd(), "public", "uploads", gameCode.toUpperCase());
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), buffer);
  return `/uploads/${gameCode.toUpperCase()}/${filename}`;
}

/** Best-effort removal of locally stored uploads (dev). */
export async function deleteStoredPhoto(storageUrl: string): Promise<void> {
  if (!storageUrl.startsWith("/uploads/")) return;
  const filePath = path.join(process.cwd(), "public", storageUrl);
  try {
    await unlink(filePath);
  } catch {
    // file may already be gone
  }
}
