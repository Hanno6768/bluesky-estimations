/** Keep Arabic letters and combining marks. Exclude control characters, paths and extensions. */
export function exportFilename(name: string, now: Date): string {
  const clean = name
    .normalize("NFKC")
    .replace(/[^\p{L}\p{M}\p{N}_ -]+/gu, " ")
    .replace(/\s+/gu, " ")
    .replace(/^[\s_-]+|[\s_-]+$/gu, "");

  // Stay within common filesystem byte limits including the date and suffix.
  let stem = "";
  for (const char of clean) {
    if (Buffer.byteLength(stem + char) > 180) break;
    stem += char;
  }
  return `${stem.trim() || "BlueSky"}_${now.toISOString().slice(0, 10)}.xlsx`;
}

export function attachmentHeader(filename: string): string {
  const fallback = /^[a-z0-9_ .-]+$/i.test(filename) ? filename : `BlueSky_${filename.slice(-15)}`;
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}
