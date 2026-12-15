# Modifications

Fork of [milind-soni/OpenMausBot](https://github.com/milind-soni/OpenMausBot) at `c02f615769dfce9468d0ef84b2b26bee1ecacd49` (0.1.206), Apache-2.0.

## feat/count-thought-tokens

`server/drivers/billed-output.ts`, used by `server/drivers/openai-chat.ts`.

Gemini's OpenAI-compatible endpoint puts thought tokens in `total_tokens` and omits them from `completion_tokens`. The ledger and the spend caps count the output field, so those tokens were invisible to the caps. When `total_tokens` is greater than `prompt_tokens + completion_tokens`, the difference is added to the billed output. Usage objects without that gap are unchanged.

## grok-style actions

`shared/action-policy.ts`. A bot on an OpenAI-compatible model (Gemini) keeps Grok Bot's choice: Read-only, Auto-review, or Run everything, plus Auto-review, Needs approval, Blocked, or Always allow on a tool. Chats follow the bot. Auto-review runs reads, edits, and ordinary commands, and asks before a destructive command, a send, or a tool it does not know. The older Ask / Full access levels stay for every other engine, and for a bot that has no policy yet.

Each conversation also keeps `conversationId`, the same UUID as its thread, so a later handoff to Cursor or Grok Bot has a stable id.

## gemini image models

`server/drivers/gemini-chat-image.ts`, called from `server/drivers/openai-chat.ts`. Google's OpenAI chat endpoint answers HTTP 400 `Unhandled generated data mime type: image/jpeg` when the model is an image model such as `gemini-nano-banana-3`. That turn then calls native `models/{model}:generateContent` with `responseModalities: ["TEXT","IMAGE"]` and emits `assistant_image`. Other hosts and ordinary chat models are unchanged.

## terminal transcript

`src/components/TerminalStep.tsx`. The chat header can show the commands a bot types into the coding terminal. The choice is stored on this computer, per bot. A shell tool's own output is shown under the command. A cloud-terminal keystroke that only reports "typed N characters" shows the command alone.
