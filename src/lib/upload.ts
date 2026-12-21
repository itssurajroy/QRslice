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

// Signed-URL lifetime for avatar/product images: 1 year, down from 10.
// The buckets are private (migration 0020), so the signed URL stored in
// the database is the only reference to the object -- there is no
// re-sign/refresh path yet, and a signed URL cannot be revoked early
// (it stays valid until expiry even if the account is suspended).
// 1 year bounds that exposure. Trade-off, honestly: an image uploaded
// today stops loading after 1 year unless the owner re-uploads it or a
// refresh job (store the object path, re-sign before expiry) is built
// before then. Already-stored 10-year URLs are unaffected by this
// change; only new uploads get the shorter lifetime.
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 365;

/** Validates, resizes and uploads an image; returns a 1-year signed URL. Throws Error with user message. */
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
  const { data, error: e2 } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  if (e2 || !data) throw new Error("Upload failed. Try again.");
  return data.signedUrl;
}

const DANGEROUS_EXTENSIONS = new Set([
  "html",
  "htm",
  "shtml",
  "xhtml",
  "xml",
  "xsl",
  "xslt",
  "svg",
  "swf",
  "hta",
  "js",
  "mjs",
  "cjs",
  "php",
  "phtml",
  "asp",
  "aspx",
  "jsp",
  "exe",
  "dll",
  "bat",
  "cmd",
  "sh",
  "ps1",
  "psm1",
  "vbs",
  "vbe",
  "wsf",
  "wsh",
  "wsc",
  "sct",
  "jar",
  "apk",
  "msi",
  "msp",
  "msc",
  "scr",
  "com",
  "cpl",
  "pif",
  "lnk",
  "url",
  "reg",
  "ins",
  "isp",
  "lib",
  "mde",
  "nsh",
  "scf",
  "shb",
  "sys",
  "vb",
  "vxd",
  "dmg",
  "iso",
  "img",
]);

export async function uploadProductFile(file: File): Promise<string> {
  if (file.size > MAX_PRODUCT_FILE_BYTES) {
    throw new Error(`File must be ${MAX_PRODUCT_FILE_MB} MB or smaller.`);
  }
  if (
    /svg|html|javascript|x-sh|x-msdownload|x-executable|text\/xml|application\/xml/i.test(file.type)
  ) {
    throw new Error("This file type is not allowed for security reasons.");
  }
  // Reject dangerous extensions anywhere in the name (evil.html.png) and
  // files with no extension, not just a dangerous final extension.
  const nameParts = file.name.toLowerCase().split(".");
  const ext = (nameParts.pop() || "").replace(/[^a-z0-9]/g, "");
  const innerExtensions = nameParts.slice(1).map((part) => part.replace(/[^a-z0-9]/g, ""));
  if (
    !ext ||
    DANGEROUS_EXTENSIONS.has(ext) ||
    innerExtensions.some((e) => DANGEROUS_EXTENSIONS.has(e))
  ) {
    throw new Error("This file type is not allowed for security reasons.");
  }
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Please sign in again.");
  const path = `${u.user.id}/${crypto.randomUUID()}.${ext}`;
  // Force a download content type so a stored file can never be rendered as
  // HTML/SVG in the browser when a buyer opens its signed URL. Note: this is
  // client-side defense only; the bucket itself must also enforce size/MIME
  // limits in Supabase, since uploads go straight to storage with the user JWT.
  const { error } = await supabase.storage
    .from("product-files")
    .upload(path, file, { contentType: "application/octet-stream" });
  if (error) throw new Error("Upload failed. Try again.");
  return path;
}
