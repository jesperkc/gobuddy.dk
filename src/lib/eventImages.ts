import { supabase } from "./supabase";

const BUCKET = "event-images";
const MAX_WIDTH = 1600;

/** Scale down to a web-sized JPEG, so a photo straight from a camera neither hits the size limit nor loads slowly. */
async function toWebJpeg(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(1, MAX_WIDTH / image.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const ctx = canvas.getContext("2d")!;
    // JPEG has no transparency; without this, transparent logos turn black.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    return await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Billedet kunne ikke behandles"))), "image/jpeg", 0.85),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Upload an image for an official event (admins only, enforced by storage policies). Returns its public URL. */
export async function uploadEventImage(file: File): Promise<string> {
  const blob = await toWebJpeg(file);
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Best effort: a leftover file is harmless, so failures are only logged. */
export async function deleteEventImage(publicUrl: string) {
  const path = publicUrl.split(`/${BUCKET}/`)[1];
  if (!path) return;
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) console.error("Could not delete event image:", error);
}
