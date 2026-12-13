// Where avatar images live.
// On Vercel the server's disk is read-only, so images go to Vercel Blob.
// Locally (no Blob token) they are written to server/uploads/avatars as before.
import fs from "node:fs/promises";
import path from "node:path";
import { put, del } from "@vercel/blob";
import { config } from "../config.js";

const AVATAR_DIR = path.join(config.uploadsDir, "avatars");
const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

/** Save the image and return the URL to store in profiles.avatar_url. */
export async function saveAvatar(file, buffer, contentType) {
  if (useBlob) {
    const blob = await put(`avatars/${file}`, buffer, { access: "public", contentType });
    return blob.url;
  }
  await fs.mkdir(AVATAR_DIR, { recursive: true });
  await fs.writeFile(path.join(AVATAR_DIR, file), buffer);
  return `/uploads/avatars/${file}`;
}

/** Delete a previously saved avatar. Ignores URLs it did not create (e.g. seed data). */
export async function removeAvatar(url) {
  if (!url) return;
  if (url.startsWith("/uploads/avatars/")) {
    await fs.unlink(path.join(AVATAR_DIR, path.basename(url))).catch(() => {});
  } else if (useBlob && /^https:\/\/[^/]+\.blob\.vercel-storage\.com\//.test(url)) {
    await del(url).catch((err) => console.error("[avatar] delete failed:", err.message));
  }
}
