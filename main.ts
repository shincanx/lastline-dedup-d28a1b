// Last-Line Deduper, first entry: walk the file backwards with a Set.
//
// What the bounty asks: from a UTF-8 text file, keep one copy of every
// distinct line -- the copy standing at that line's last occurrence --
// and write the survivors in the order of those last occurrences,
// byte-exactly, each line closed by one LF.
//
// Reading the file backwards makes the rule easy to apply. The first
// time the backward walk reaches a line is, by construction, that
// line's last occurrence in the file. So the walk keeps a line exactly
// when it has never been met before, remembers it in a Set, and the
// survivors collected this way only need reversing to stand in the
// required order.
//
// Comparing lines must be byte-exact: no trimming, no case folding, no
// Unicode normalization, and a byte-order mark belongs to its line.
// Decoding the raw buffer as latin1 gives one code unit per byte, with
// the code unit equal to the byte value, so two decoded line strings
// are equal precisely when the byte sequences are. Set membership on
// those strings is therefore a byte-exact comparison, and the output
// bytes are copied from the original buffer rather than re-encoded,
// so nothing about the encoding can drift.
//
// A line ends at LF only. The walk searches for "\n" and nothing else,
// which leaves U+2028, U+2029, U+0085, vertical tab and form feed as
// ordinary characters inside a line, as the rules require. The input
// is promised to end with a single LF; a missing final LF is handled
// the same way rather than dropping a character.
//
// File contract from the kit rules: the program takes no arguments,
// stdin is empty and stdout is not read. It reads the one <id>.in file
// in $MAKEFUN_INPUT_DIR (fallback /input) and writes <id>.out in
// $MAKEFUN_OUTPUT_DIR (fallback /output), exiting with code 0.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

let inputName = "";
for (const name of readdirSync(inputDir)) {
  if (name.endsWith(".in")) {
    inputName = name;
    break;
  }
  if (inputName === "") inputName = name;
}
const outputName = inputName.endsWith(".in")
  ? inputName.slice(0, -3) + ".out"
  : inputName + ".out";

const buf = readFileSync(inputDir + "/" + inputName);
const text = buf.toString("latin1");

const seen = new Set();
// Survivors as one flat list of start/end offset pairs, gathered back
// to front; a flat number list avoids one small array per kept line.
const kept = [];
let keptBytes = 0;

let end = text.length;
while (end > 0) {
  const lineEnd = text.charCodeAt(end - 1) === 10 ? end - 1 : end;
  const lineStart = lineEnd === 0 ? 0 : text.lastIndexOf("\n", lineEnd - 1) + 1;
  const line = text.slice(lineStart, lineEnd);
  // A single Set operation per line: adding a line that is already
  // present changes nothing, so growth of the set marks a survivor.
  const sizeBefore = seen.size;
  seen.add(line);
  if (seen.size !== sizeBefore) {
    kept.push(lineStart, lineEnd);
    keptBytes += lineEnd - lineStart + 1; // the line plus its LF
  }
  end = lineStart;
}

const out = Buffer.allocUnsafe(keptBytes);
let pos = 0;
for (let i = kept.length - 2; i >= 0; i -= 2) {
  buf.copy(out, pos, kept[i], kept[i + 1]);
  pos += kept[i + 1] - kept[i];
  out[pos++] = 10;
}

writeFileSync(outputDir + "/" + outputName, out);
