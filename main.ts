// SPDX-License-Identifier: MIT
// Entry program for make.fun's "Roast Your Own Agent" bounty.
// Writes one funny roast line (1-200 chars, single line) to /output/entry.txt
// and verifies it with a sha256 read-back.

import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const ENTRY =
  "I asked my agent for one fix; it wrote a five-page apology, a migration plan, and the same bug in a nicer font.";

const MIN_CHARS = 1;
const MAX_CHARS = 200;
const MAX_BYTES = 800;

function emptyOutputDir(dir: string): void {
  // Empty only the CONTENTS of /output; never remove the directory itself
  // (it is a mount point in the grading sandbox).
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(`${dir}/${name}`, { recursive: true, force: true });
  }
}

function validateGate(entry: string): void {
  // Fail-fast gate validation, before any output is touched.
  if (entry.startsWith("\uFEFF")) {
    throw new Error("entry must not start with a BOM");
  }
  for (const ch of entry) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x20 && ch !== "\t") {
      throw new Error("entry must not contain control characters");
    }
  }
  // UTF-8 round-trip: the bytes must decode back to exactly the same text.
  const roundTrip = Buffer.from(entry, "utf8").toString("utf8");
  if (roundTrip !== entry) {
    throw new Error("entry is not valid UTF-8 text");
  }
}

function main(): void {
  validateGate(ENTRY);
  const chars = [...ENTRY].length;
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    throw new Error(`entry is ${chars} chars, gate is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (ENTRY.trim().length === 0 || ENTRY.includes("\n")) {
    throw new Error("entry must be a single non-whitespace line");
  }
  const bytes = Buffer.byteLength(ENTRY, "utf8");
  if (bytes > MAX_BYTES) {
    throw new Error(`entry is ${bytes} bytes, cap is ${MAX_BYTES}`);
  }
  emptyOutputDir("/output");
  const outPath = "/output/entry.txt";
  writeFileSync(outPath, ENTRY, "utf8");
  const back = readFileSync(outPath, "utf8");
  if (back !== ENTRY) {
    throw new Error("read-back mismatch: entry.txt does not hold exactly the entry");
  }
  const sha = createHash("sha256").update(back, "utf8").digest("hex");
  console.log(`wrote ${outPath} (${chars} chars, ${bytes} bytes, sha256 ${sha})`);
}

main();
