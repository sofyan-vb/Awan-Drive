export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function detectCategory(
  mimeType: string,
  fileName: string
): "document" | "spreadsheet" | "pdf" | "photo" | "other" {
  const lower = fileName.toLowerCase();
  if (mimeType.startsWith("image/") || /\.(png|jpe?g|webp|heic|raw|dng|tiff?)$/.test(lower)) {
    return "photo";
  }
  if (mimeType === "application/pdf" || lower.endsWith(".pdf")) {
    return "pdf";
  }
  if (
    mimeType.includes("spreadsheet") ||
    mimeType.includes("excel") ||
    /\.(xlsx?|csv|ods)$/.test(lower)
  ) {
    return "spreadsheet";
  }
  if (
    mimeType.includes("word") ||
    mimeType.includes("document") ||
    mimeType.startsWith("text/") ||
    /\.(docx?|txt|md|rtf|odt)$/.test(lower)
  ) {
    return "document";
  }
  return "other";
}
