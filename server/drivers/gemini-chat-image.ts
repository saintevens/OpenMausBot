/** Google's OpenAI chat endpoint returns this when an image model answers with a JPEG. */
export const GEMINI_CHAT_IMAGE_ERROR = "Unhandled generated data mime type: image/jpeg";

/** The native generateContent root for a Gemini OpenAI-compatible base, or null for any other host. */
export function geminiImageHost(apiUrl: string): string | null {
  let url: URL;
  try { url = new URL(apiUrl); } catch { return null; }
  if (url.hostname !== "generativelanguage.googleapis.com") return null;
  const path = url.pathname.replace(/\/openai\/?$/, "").replace(/\/$/, "");
  return `${url.origin}${path}`;
}

function textOf(content: string | Array<{ type: string; text?: string }> | null): string {
  if (typeof content === "string") return content.trim();
  if (!Array.isArray(content)) return "";
  return content.filter((part) => part.type === "text").map((part) => part.text ?? "").join("\n").trim();
}

/** The latest thing the person asked, which is the prompt an image model should draw. */
export function lastUserPrompt(messages: readonly { role: string; content: string | Array<{ type: string; text?: string }> | null }[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message?.role !== "user") continue;
    const text = textOf(message.content);
    if (text) return text;
  }
  return "";
}

export interface GeminiDrawnImage {
  data: string;
  text: string;
}

/** Draws `prompt` on Gemini's native generateContent, which can return the JPEG the chat endpoint refuses. */
export async function geminiNativeImage(options: {
  base: string;
  key: string;
  model: string;
  prompt: string;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}): Promise<GeminiDrawnImage> {
  const model = options.model.replace(/^models\//, "");
  const fetchImpl = options.fetchImpl ?? fetch;
  const response = await fetchImpl(`${options.base}/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": options.key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: options.prompt }] }],
      generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
    }),
    signal: options.signal,
  });
  const body = await response.text();
  if (!response.ok) throw new Error(body.slice(0, 300) || `Gemini image request failed (HTTP ${response.status})`);
  let parsed: { candidates?: Array<{ content?: { parts?: Array<{ text?: string; inlineData?: { data?: string } }> } }> };
  try { parsed = JSON.parse(body) as typeof parsed; } catch { throw new Error("Gemini image response was not JSON"); }
  const parts = parsed.candidates?.[0]?.content?.parts ?? [];
  const data = [...parts].reverse().find((part) => part.inlineData?.data)?.inlineData?.data;
  if (!data) throw new Error("Gemini image response had no picture");
  const text = parts.map((part) => part.text?.trim() ?? "").filter(Boolean).join("\n");
  return { data, text };
}
