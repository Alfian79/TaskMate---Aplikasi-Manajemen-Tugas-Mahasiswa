// [M5-TAMBAHAN] FUNGSI BANTU LAMPIRAN
import { AttachmentSource } from "@/types/attachment";

export function formatFileSize(size?: number): string {
  if (size === undefined) return "Ukuran tidak diketahui";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function getSourceLabel(source: AttachmentSource): string {
  if (source === "document") return "Dokumen";
  if (source === "gallery") return "Galeri";
  return "Kamera";
}
