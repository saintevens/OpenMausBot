import { describe, expect, it } from "vitest";

import { billedOutputTokens } from "./billed-output.ts";

describe("billedOutputTokens", () => {
  it("adds tokens that total_tokens counts and completion_tokens hides", () => {
    expect(billedOutputTokens({ prompt_tokens: 10, completion_tokens: 15, total_tokens: 217 }, 15)).toBe(207);
  });

  it("leaves the visible count alone when total_tokens matches or is absent", () => {
    expect(billedOutputTokens({ prompt_tokens: 10, completion_tokens: 15, total_tokens: 25 }, 15)).toBe(15);
    expect(billedOutputTokens({ prompt_tokens: 10, completion_tokens: 15 }, 15)).toBe(15);
  });

  it("does not invent a count from a malformed usage object", () => {
    expect(billedOutputTokens({ prompt_tokens: "10", completion_tokens: -1, total_tokens: 100 }, -1)).toBe(-1);
    expect(billedOutputTokens(undefined, 0)).toBe(0);
    expect(billedOutputTokens({ prompt_tokens: 10, completion_tokens: 15, total_tokens: 20 }, 15)).toBe(15);
  });
});
