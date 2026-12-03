// [M5-TAMBAHAN] TIPE DATA LAMPIRAN
export type AttachmentSource = "document" | "gallery" | "camera";

export interface Attachment {
  readonly id: string;
  source: AttachmentSource;
  name: string;
  uri: string;
  size?: number;
  mimeType?: string;
}

export type NewAttachment = Omit<Attachment, "id">;
