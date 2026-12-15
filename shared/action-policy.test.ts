import { describe, expect, it } from "vitest";

import { decideAction, parseActionPolicy } from "./action-policy.ts";

describe("parseActionPolicy", () => {
  it("keeps a mode and drops tools that follow it", () => {
    expect(parseActionPolicy({ mode: "auto_review", tools: { bash: "auto_review", send_email: "needs_approval" } })).toEqual({
      ok: true,
      policy: { mode: "auto_review", tools: { send_email: "needs_approval" } },
    });
  });

  it("rejects an unknown mode", () => {
    expect(parseActionPolicy({ mode: "full" }).ok).toBe(false);
  });
});

describe("decideAction", () => {
  const review = { mode: "auto_review" as const };

  it("lets Run everything through, except a tool set to ask or blocked", () => {
    expect(decideAction({ mode: "run_everything" }, { name: "bash", readOnly: false }, { command: "rm -rf /" }).effect).toBe("allow");
    expect(decideAction({ mode: "run_everything", tools: { bash: "needs_approval" } }, { name: "bash", readOnly: false }).effect).toBe("ask");
    expect(decideAction({ mode: "run_everything", tools: { bash: "blocked" } }, { name: "bash", readOnly: false }).effect).toBe("block");
  });

  it("lets Read-only read and blocks a change, unless that tool is always allowed", () => {
    expect(decideAction({ mode: "read_only" }, { name: "read_file", readOnly: true }).effect).toBe("allow");
    expect(decideAction({ mode: "read_only" }, { name: "bash", readOnly: false }, { command: "ls" }).effect).toBe("allow");
    expect(decideAction({ mode: "read_only" }, { name: "write_file", readOnly: false }).effect).toBe("block");
    expect(decideAction({ mode: "read_only", tools: { write_file: "always_allow" } }, { name: "write_file", readOnly: false }).effect).toBe("allow");
  });

  it("lets Auto-review read and edit, and asks before a destructive command or a send", () => {
    expect(decideAction(review, { name: "read_file", readOnly: true }).effect).toBe("allow");
    expect(decideAction(review, { name: "write_file", readOnly: false }).effect).toBe("allow");
    expect(decideAction(review, { name: "bash", readOnly: false }, { command: "pip install requests" }).effect).toBe("allow");
    expect(decideAction(review, { name: "bash", readOnly: false }, { command: "rg foo" }).effect).toBe("allow");
    expect(decideAction(review, { name: "bash", readOnly: false }, { command: "rm -rf build" }).effect).toBe("ask");
    expect(decideAction(review, { name: "send_email", readOnly: false }).effect).toBe("ask");
    expect(decideAction(review, { name: "create_bot", readOnly: false }).effect).toBe("ask");
  });
});
