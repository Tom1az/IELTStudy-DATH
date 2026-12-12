// Uploads kept on this machine, for local development without a Supabase project. It works like
// Supabase's signed URLs: POST /uploads hands out a short-lived signed URL, the browser PUTs the
// file to it (PUT /uploads/local), and passages read it back from /uploads/files/<path>.
// Never used in production, where Supabase Storage must be configured (storage.service.ts).
import { createHmac, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import type { Readable } from "node:stream";
import { httpError } from "../../shared/http-error.ts";

// Object paths of local files start with this, so they are told apart from Storage paths
export const LOCAL_PREFIX = "local/";
// Same lifetime as a Supabase signed upload URL
const UPLOAD_URL_SECONDS = 2 * 60 * 60;
// Big enough for a lesson video
const MAX_BYTES = 500 * 1024 * 1024;

// backend/uploads by default (ignored by git)
export const localUploadDir = () =>
  path.resolve(
    process.env.LOCAL_UPLOAD_DIR ?? fileURLToPath(new URL("../../../uploads", import.meta.url)),
  );

export const localStorageAllowed = () => process.env.NODE_ENV !== "production";

const sign = (payload: string) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return createHmac("sha256", secret).update(`local-upload:${payload}`).digest("base64url");
};

// "<payload>.<signature>", the payload being the object path and an expiry time
const makeToken = (objectPath: string) => {
  const payload = Buffer.from(
    JSON.stringify({ p: objectPath, e: Math.floor(Date.now() / 1000) + UPLOAD_URL_SECONDS }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
};

const readToken = (token: string) => {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const { p, e } = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
    p: string;
    e: number;
  };
  if (typeof p !== "string" || !p.startsWith(LOCAL_PREFIX) || e < Date.now() / 1000) return null;
  return p;
};

// The URL is relative: the frontend reaches the API through its own origin (Next.js rewrites)
export const createLocalUploadTicket = (objectPath: string) => {
  const localPath = `${LOCAL_PREFIX}${objectPath}`;
  return { uploadUrl: `/api/v1/uploads/local?token=${makeToken(localPath)}`, path: localPath };
};

// Writes the PUT body to disk, at the path the token was signed for
export const saveLocalUpload = async (token: string, body: Readable) => {
  const objectPath = readToken(token);
  if (!objectPath) throw httpError(403, "This upload link is invalid or has expired");

  const file = path.join(localUploadDir(), objectPath.slice(LOCAL_PREFIX.length));
  if (!file.startsWith(localUploadDir() + path.sep)) throw httpError(400, "Invalid upload path");
  await fs.promises.mkdir(path.dirname(file), { recursive: true });

  let bytes = 0;
  const sizeCheck = async function* (source: AsyncIterable<Buffer>) {
    for await (const chunk of source) {
      bytes += chunk.length;
      if (bytes > MAX_BYTES) throw httpError(413, "The file is larger than 500 MB");
      yield chunk;
    }
  };
  try {
    await pipeline(body, sizeCheck, fs.createWriteStream(file));
  } catch (err) {
    await fs.promises.rm(file, { force: true });
    throw err;
  }
  return objectPath;
};

// The read URL of an uploaded local file, or null if it isn't there (never uploaded)
export const localMediaUrl = (objectPath: string) => {
  const rest = objectPath.slice(LOCAL_PREFIX.length);
  const file = path.join(localUploadDir(), rest);
  if (!file.startsWith(localUploadDir() + path.sep) || !fs.existsSync(file)) return null;
  return `/api/v1/uploads/files/${rest.split("/").map(encodeURIComponent).join("/")}`;
};
