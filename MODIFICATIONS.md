# Modifications

Fork of [milind-soni/OpenMausBot](https://github.com/milind-soni/OpenMausBot) at `c02f615769dfce9468d0ef84b2b26bee1ecacd49` (0.1.206), Apache-2.0.

## feat/count-thought-tokens

`server/drivers/billed-output.ts`, used by `server/drivers/openai-chat.ts`.

Gemini's OpenAI-compatible endpoint puts thought tokens in `total_tokens` and omits them from `completion_tokens`. The ledger and the spend caps count the output field, so those tokens were invisible to the caps. When `total_tokens` is greater than `prompt_tokens + completion_tokens`, the difference is added to the billed output. Usage objects without that gap are unchanged.
