// Gemini's OpenAI-compatible endpoint bills thought tokens inside total_tokens and
// leaves them out of completion_tokens. The ledger and the spend caps count the
// output field, so a hidden gap would undercount real spend.

const finite = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;

/** Visible completion tokens, plus any tokens the provider billed but did not
 * report as completion tokens. `fallback` is returned unchanged when there is
 * no such gap, including when the usage object is missing or malformed. */
export function billedOutputTokens(
  usage: { prompt_tokens?: unknown; completion_tokens?: unknown; total_tokens?: unknown } | null | undefined,
  fallback: number,
): number {
  const prompt = finite(usage?.prompt_tokens);
  const completion = finite(usage?.completion_tokens);
  const total = finite(usage?.total_tokens);
  if (prompt !== undefined && completion !== undefined && total !== undefined && total > prompt + completion) {
    return total - prompt;
  }
  return fallback;
}
