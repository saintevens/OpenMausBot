import { describe, expect, it, vi } from "vitest";
import { geminiImageHost, geminiNativeImage, lastUserPrompt } from "./gemini-chat-image.ts";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64");

describe("geminiImageHost", () => {
  it("keeps Google's native root and ignores every other host", () => {
    expect(geminiImageHost("https://generativelanguage.googleapis.com/v1beta/openai/")).toBe("https://generativelanguage.googleapis.com/v1beta");
    expect(geminiImageHost("https://openrouter.ai/api/v1")).toBeNull();
  });
});

describe("geminiNativeImage", () => {
  it("reads the picture and any caption from generateContent", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: "A giraffe." }, { inlineData: { mimeType: "image/jpeg", data: JPEG } }] } }],
    })));
    await expect(geminiNativeImage({
      base: "https://generativelanguage.googleapis.com/v1beta",
      key: "test-key",
      model: "models/gemini-nano-banana-3",
      prompt: "a giraffe",
      fetchImpl,
    })).resolves.toEqual({ data: JPEG, text: "A giraffe." });
    const call = fetchImpl.mock.calls[0];
    expect(call?.[0]).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-nano-banana-3:generateContent");
    const init = call?.[1];
    expect(JSON.parse(String(init?.body)).contents[0].parts[0].text).toBe("a giraffe");
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("test-key");
  });
});

describe("lastUserPrompt", () => {
  it("uses the latest user text", () => {
    expect(lastUserPrompt([
      { role: "user", content: "earlier" },
      { role: "assistant", content: "ok" },
      { role: "user", content: [{ type: "text", text: "create an image of a giraffe" }] },
    ])).toBe("create an image of a giraffe");
  });
});
