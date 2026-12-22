import { describe, expect, it } from "vitest";
import { validateChatAttachment, MAX_CHAT_ATTACHMENT_BYTES } from "./chat-attachments";

const pdf = Buffer.from("%PDF-1.7\nexample");
const png = Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0]);

describe("validateChatAttachment", () => {
  it("accepts a small PDF with a matching signature", () => {
    const result = validateChatAttachment({ name: "report.pdf", mimeType: "application/pdf", dataBase64: pdf.toString("base64") });
    expect(result?.sizeBytes).toBe(pdf.length);
  });

  it("accepts supported PNG images", () => {
    expect(validateChatAttachment({ name: "photo.png", mimeType: "image/png", dataBase64: png.toString("base64") })?.mimeType).toBe("image/png");
  });

  it("rejects a mismatched MIME type or file signature", () => {
    expect(validateChatAttachment({ name: "fake.pdf", mimeType: "application/pdf", dataBase64: png.toString("base64") })).toBeNull();
  });

  it("rejects path separators and malformed base64", () => {
    expect(validateChatAttachment({ name: "../report.pdf", mimeType: "application/pdf", dataBase64: pdf.toString("base64") })?.name).toBe(".._report.pdf");
    expect(validateChatAttachment({ name: "bad.pdf", mimeType: "application/pdf", dataBase64: "not base64!" })).toBeNull();
  });

  it("rejects files above the 2 MB limit", () => {
    const large = Buffer.alloc(MAX_CHAT_ATTACHMENT_BYTES + 1);
    large.write("%PDF-");
    expect(validateChatAttachment({ name: "large.pdf", mimeType: "application/pdf", dataBase64: large.toString("base64") })).toBeNull();
  });
});
