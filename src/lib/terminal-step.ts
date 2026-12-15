import type { Message } from "@/state/store";
import { nameIsCommand } from "../../shared/tool-name";

type Tool = NonNullable<Message["tool"]>;

const SHELL = new Set(["bash", "shell", "terminal", "run_command", "execute", "computer_exec"]);
const TERMINAL_APP = /terminal|xterm|konsole|alacritty|kitty|wezterm/i;

function bare(name: string): string {
  return name.replace(/^mcp__.+?__/, "").toLowerCase();
}

function objectOf(raw: string | undefined): Record<string, unknown> | undefined {
  if (!raw?.trim().startsWith("{")) return;
  try {
    const value = JSON.parse(raw) as unknown;
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
  } catch {
    return;
  }
}

function typed(input: string | undefined): string | undefined {
  const text = objectOf(input)?.text;
  return typeof text === "string" && text.trim() ? text.trimEnd() : undefined;
}

/** A step that put something into a coding terminal, or ran a shell command. */
export function isTerminalStep(message: Message): boolean {
  const tool = message.kind === "activity" ? message.tool : undefined;
  if (!tool) return false;
  const name = bare(tool.name);
  if (SHELL.has(name) || nameIsCommand(tool.name)) return true;
  if (name === "computer_type_text") return Boolean(typed(tool.input));
  if (name === "computer_launch_app") return TERMINAL_APP.test(tool.input ?? "");
  return false;
}

export interface TerminalView {
  command?: string;
  output?: string;
  note?: string;
}

function readable(raw: string | undefined): string | undefined {
  if (!raw?.trim()) return;
  const body = objectOf(raw);
  const text = typeof body?.result === "string" ? body.result.trim() : raw.trim();
  if (/^Typed \d+ character/.test(text)) return;
  if (text.startsWith("window_id=") || text.includes("element_token")) return;
  if (/^Permission denied or expired/.test(text)) return;
  return text;
}

/** The command that was typed or run, and any output the tool actually returned. */
export function terminalView(tool: Tool): TerminalView {
  const name = bare(tool.name);
  if (name === "computer_type_text") return { command: typed(tool.input), output: readable(tool.output) };
  if (name === "computer_launch_app") {
    const path = objectOf(tool.input)?.launch_path;
    const app = typeof path === "string" ? path.split("/").pop() : undefined;
    return { note: app ? `Opened ${app}` : "Opened a terminal" };
  }
  const command = (tool.summary?.trim() || tool.input?.trim() || (nameIsCommand(tool.name) ? tool.name.trim() : "")) || undefined;
  return { command, output: readable(tool.output) };
}
