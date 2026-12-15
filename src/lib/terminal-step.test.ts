import { describe, expect, it } from "vitest";
import type { Message } from "@/state/store";
import { isTerminalStep, terminalView } from "./terminal-step";

function step(name: string, extra: Partial<NonNullable<Message["tool"]>> = {}): Message {
  return { id: "m", parentId: null, role: "bot", kind: "activity", at: 1, tool: { name, ok: true, ...extra } };
}

describe("isTerminalStep", () => {
  it("keeps a command typed into the computer terminal and a shell call", () => {
    expect(isTerminalStep(step("computer_type_text", { input: JSON.stringify({ text: "pip install requests" }) }))).toBe(true);
    expect(isTerminalStep(step("bash", { summary: "ls" }))).toBe(true);
    expect(isTerminalStep(step("computer_launch_app", { input: JSON.stringify({ launch_path: "xfce4-terminal" }) }))).toBe(true);
  });

  it("leaves window checks and empty typing out", () => {
    expect(isTerminalStep(step("computer_get_window_state", { input: "{\"window_id\":1}" }))).toBe(false);
    expect(isTerminalStep(step("computer_type_text", { input: "{\"text\":\"  \"}" }))).toBe(false);
    expect(isTerminalStep(step("computer_click"))).toBe(false);
  });
});

describe("terminalView", () => {
  it("shows the typed command and skips the delivery receipt", () => {
    const view = terminalView({
      name: "computer_type_text",
      input: JSON.stringify({ text: "pip list \n" }),
      output: JSON.stringify({ ok: true, result: "Typed 9 character(s) (terminal emulator: pty/XTest key events)." }),
    });
    expect(view).toEqual({ command: "pip list", output: undefined });
  });

  it("keeps a shell command's own output", () => {
    expect(terminalView({ name: "bash", summary: "echo hi", output: "hi\n" })).toEqual({ command: "echo hi", output: "hi" });
  });
});
