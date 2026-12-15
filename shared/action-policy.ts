/** Grok Bot's approval model, stored on the bot. Chats follow the bot: a conversation does not keep a level of its own.
 * Auto-review is the local stand-in for Grok Bot's reviewer: reads and ordinary edits run, and a change that can
 * delete, send, or leave the machine asks first. */

export const ACTION_MODES = ["read_only", "auto_review", "run_everything"] as const;
export type ActionMode = (typeof ACTION_MODES)[number];

export const TOOL_ACTIONS = ["auto_review", "needs_approval", "blocked", "always_allow"] as const;
export type ToolAction = (typeof TOOL_ACTIONS)[number];

export interface ActionPolicy {
  mode: ActionMode;
  /** A tool whose choice is not the mode's default. The key is the tool's name. */
  tools?: Record<string, ToolAction>;
}

export type ActionEffect = "allow" | "ask" | "block";

export interface ActionDecision {
  effect: ActionEffect;
  /** Shown to the model when the action does not run. */
  reason?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_TOOLS = 128;
const MAX_KEY = 80;

const EDIT = /(?:^|_)(write|edit|str_replace|apply_patch|create_file|update_file|notebook)(?:_|$)/;
const SENSITIVE = /(?:^|_)(send|publish|share|delete|remove|credential|secret|login|payment|mcp_server|app_settings|trigger|vm_exec)(?:_|$)/;
const DESTRUCTIVE = /\b(rm|sudo|chmod|chown|mkfs|dd|shutdown|reboot|mkfifo|git\s+push|git\s+reset\s+--hard|curl[^|]*\|\s*(?:sh|bash)|wget[^|]*\|\s*(?:sh|bash))\b|>\s*\/|>>/;
const PLAIN_READ = /^(?:cat|head|tail|ls|pwd|rg|grep|find|wc|stat|file|git\s+(?:status|diff|log|show)|sed\s+-n)\b/;

export function isConversationId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function isActionMode(value: unknown): value is ActionMode {
  return typeof value === "string" && (ACTION_MODES as readonly string[]).includes(value);
}

export function isToolAction(value: unknown): value is ToolAction {
  return typeof value === "string" && (TOOL_ACTIONS as readonly string[]).includes(value);
}

export function parseActionPolicy(value: unknown): { ok: true; policy: ActionPolicy | undefined } | { ok: false; error: string } {
  if (value === null) return { ok: true, policy: undefined };
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, error: "actionPolicy must be an object or null" };
  const mode = (value as { mode?: unknown }).mode;
  if (!isActionMode(mode)) return { ok: false, error: "actionPolicy.mode must be read_only, auto_review, or run_everything" };
  const raw = (value as { tools?: unknown }).tools;
  if (raw === undefined) return { ok: true, policy: { mode } };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "actionPolicy.tools must be an object" };
  const entries = Object.entries(raw);
  if (entries.length > MAX_TOOLS) return { ok: false, error: `actionPolicy.tools holds at most ${MAX_TOOLS} tools` };
  const tools: Record<string, ToolAction> = {};
  for (const [key, choice] of entries) {
    if (!key || key.length > MAX_KEY || key !== key.trim()) return { ok: false, error: "actionPolicy.tools keys are tool names" };
    if (!isToolAction(choice)) return { ok: false, error: `actionPolicy.tools.${key} must be auto_review, needs_approval, blocked, or always_allow` };
    if (choice !== "auto_review") tools[key] = choice;
  }
  return { ok: true, policy: { mode, ...(Object.keys(tools).length ? { tools } : {}) } };
}

function commandOf(args: Record<string, unknown>): string {
  for (const key of ["command", "cmd", "script"]) {
    const value = args[key];
    if (typeof value === "string") return value;
  }
  return "";
}

function plainRead(command: string): boolean {
  const text = command.trim();
  if (!text || /[|&;`$<>]/.test(text)) return false;
  return PLAIN_READ.test(text);
}

function risky(name: string, args: Record<string, unknown>): boolean {
  if (SENSITIVE.test(name)) return true;
  const command = commandOf(args);
  return command !== "" && DESTRUCTIVE.test(command);
}

/** What this bot does with one tool call. `readOnly` is the tool's own annotation. */
export function decideAction(
  policy: ActionPolicy,
  tool: { name: string; readOnly: boolean },
  args: Record<string, unknown> = {},
): ActionDecision {
  const choice = policy.tools?.[tool.name];
  if (choice === "blocked") return { effect: "block", reason: `${tool.name} is set to Blocked, so it did not run.` };
  if (choice === "always_allow") return { effect: "allow" };
  if (choice === "needs_approval") return { effect: "ask" };
  if (policy.mode === "run_everything") return { effect: "allow" };
  if (policy.mode === "read_only") {
    if (tool.readOnly || plainRead(commandOf(args))) return { effect: "allow" };
    return { effect: "block", reason: "Read-only is on. Grok-style review blocks anything that would make a change." };
  }
  if (tool.readOnly || EDIT.test(tool.name) || plainRead(commandOf(args))) return { effect: "allow" };
  if (risky(tool.name, args)) return { effect: "ask" };
  if (/(?:^|_)(?:bash|shell|computer)(?:_|$)/.test(tool.name)) return { effect: "allow" };
  return { effect: "ask" };
}
