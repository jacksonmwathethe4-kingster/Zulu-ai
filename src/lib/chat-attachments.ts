export type IncomingChatAttachment = { name: string; mimeType: string; dataBase64: string };
export type ValidatedChatAttachment = IncomingChatAttachment & { sizeBytes: number; data: Uint8Array<ArrayBuffer> };

export const MAX_CHAT_ATTACHMENT_BYTES = 2 * 1024 * 1024;
export const MAX_CHAT_ATTACHMENT_TOTAL_BYTES = 5 * 1024 * 1024;
export const MAX_CHAT_ATTACHMENTS = 3;

const allowedTypes = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);

export function validateChatAttachment(input: IncomingChatAttachment): ValidatedChatAttachment | null {
  if (!allowedTypes.has(input.mimeType) || typeof input.dataBase64 !== "string") return null;
  if (!input.name || input.name.length > 100 || /[\r\n\u0000]/.test(input.name)) return null;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(input.dataBase64) || input.dataBase64.length > 2_800_000) return null;
  const data = Buffer.from(input.dataBase64, "base64");
  if (!data.length || data.length > MAX_CHAT_ATTACHMENT_BYTES || data.toString("base64") !== input.dataBase64) return null;

  const validSignature =
    input.mimeType === "application/pdf" ? data.subarray(0, 5).toString("ascii") === "%PDF-" :
    input.mimeType === "image/png" ? data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) :
    input.mimeType === "image/jpeg" ? data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff :
    input.mimeType === "image/webp" ? data.subarray(0, 4).toString("ascii") === "RIFF" && data.subarray(8, 12).toString("ascii") === "WEBP" :
    false;
  if (!validSignature) return null;

  return {
    name: input.name.replace(/[\\/]/g, "_").trim().slice(0, 100),
    mimeType: input.mimeType,
    dataBase64: input.dataBase64,
    sizeBytes: data.length,
    data: new Uint8Array(data)
  };
}
