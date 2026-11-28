// news-image-20261127 — entry program (Node 22, standard library only).
// The poster for Friday 27 November 2026 ships in this repository as
// entry.png: a dense front-page poster with fifty verified headlines from
// the day's world news. This program checks the poster against the bounty
// limits (a genuine PNG, at most 1 MiB, at most 1024 by 1024 pixels) and
// copies it to the output directory. It uses no network, and every run
// writes the same bytes.
//
// Built 28 November 2026 for the 27 November edition: the fifty headlines
// were verified against Reuters, AP and BBC reporting of that Friday, and
// the poster was rendered at 1024 by 1024 from poster.html in this repo.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const posterPath = join(repoRoot, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const outPath = join(outDir, "entry.png");

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const MAX_BYTES = 1024 * 1024;
const MAX_SIDE = 1024;

function fail(reason) {
  throw new Error(`entry.png rejected: ${reason}`);
}

function checkPoster(bytes) {
  if (bytes.length === 0) fail("the file is empty");
  const hasSignature = PNG_SIGNATURE.every((byte, i) => bytes[i] === byte);
  if (!hasSignature) fail("the first 8 bytes are not the PNG signature");
  if (bytes.length > MAX_BYTES) {
    fail(`${bytes.length} bytes is over the ${MAX_BYTES} byte limit`);
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width === 0 || height === 0) fail("the image has a zero side");
  if (width > MAX_SIDE || height > MAX_SIDE) {
    fail(`the image is ${width}x${height}, over the ${MAX_SIDE}x${MAX_SIDE} limit`);
  }
  return { width, height };
}

if (!existsSync(posterPath)) fail(`poster not found at ${posterPath}`);

const poster = readFileSync(posterPath);
const { width, height } = checkPoster(poster);

mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, poster);

// Read the output back and confirm it is byte-identical to the poster
// in the repository, so a partial or corrupted write cannot slip through.
const writtenBack = readFileSync(outPath);
if (!writtenBack.equals(poster)) {
  fail("read-back mismatch: the output differs from the poster");
}

const digest = createHash("sha256").update(poster).digest("hex");
console.log(`ok: ${outPath} — ${width}x${height}, ${poster.length} bytes, sha256=${digest}`);
