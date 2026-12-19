import { supabase } from "@/integrations/supabase/client";
import { validateImageFile } from "./validation";

export const MAX_PRODUCT_FILE_MB = 50;
export const MAX_PRODUCT_FILE_BYTES = MAX_PRODUCT_FILE_MB * 1024 * 1024;

async function resize(file: File, max: number): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  return await new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("resize"))), "image/webp", 0.86),
  );
}

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

/** Validates, resizes and uploads an image; returns a long-lived URL. Throws Error with user message. */
export async function uploadImage(
  file: File,
  bucket: "avatars" | "products",
  max: number,
): Promise<string> {
  const err = validateImageFile(file);
  if (err) throw new Error(err);
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Please sign in again.");
  const blob = await resize(file, max);
  const path = `${u.user.id}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, blob, { contentType: "image/webp" });
  if (error) throw new Error("Upload failed. Check your connection and try again.");
  const { data, error: e2 } = await supabase.storage.from(bucket).createSignedUrl(path, TEN_YEARS);
  if (e2 || !data) throw new Error("Upload failed. Try again.");
  return data.signedUrl;
}

const DANGEROUS_EXTENSIONS = new Set([
  "html",
  "htm",
  "shtml",
  "xhtml",
  "svg",
  "js",
  "mjs",
  "php",
  "exe",
  "bat",
  "cmd",
  "sh",
  "ps1",
  "vbs",
  "jar",
  "msi",
  "scr",
  "com",
  "pif",
]);

export async function uploadProductFile(file: File): Promise<string> {
  if (file.size > MAX_PRODUCT_FILE_BYTES) {
    throw new Error(`File must be ${MAX_PRODUCT_FILE_MB} MB or smaller.`);
  }
  if (/svg|html|javascript|x-sh|x-msdownload|x-executable/i.test(file.type)) {
    throw new Error("This file type is not allowed for security reasons.");
  }
  const ext = (file.name.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
  if (DANGEROUS_EXTENSIONS.has(ext)) {
    throw new Error(`Files with extension .${ext} are not allowed for security reasons.`);
  }
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Please sign in again.");
  const path = `${u.user.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("product-files").upload(path, file);
  if (error) throw new Error("Upload failed. Try again.");
  return path;
}
