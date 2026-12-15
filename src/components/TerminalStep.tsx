import { SquareTerminal } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { terminalView } from "@/lib/terminal-step";
import type { Message } from "@/state/store";
import { ELEVATED_FLOAT, ELEVATED_HOVER } from "./elevated";

const keyFor = (botId: string) => `omb-terminal-io:${botId}`;

/** Whether this bot's chat shows terminal commands and their output. Kept on this device. */
export function useTerminalTranscript(botId: string): { on: boolean; toggle: () => void } {
  const key = keyFor(botId);
  const [on, setOn] = useState(false);
  useEffect(() => {
    try { setOn(localStorage.getItem(key) === "show"); }
    catch { setOn(false); }
  }, [key]);
  const toggle = () => {
    setOn((was) => {
      const next = !was;
      try { localStorage.setItem(key, next ? "show" : "hide"); }
      catch { /* This visit still shows the choice. */ }
      return next;
    });
  };
  return { on, toggle };
}

/** The chat header's terminal switch. */
export function TerminalToggle({ on, toggle }: { on: boolean; toggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Show terminal input and output"
      title="Show terminal input and output"
      onClick={toggle}
      className={cn(
        "flex size-9 items-center justify-center rounded-full", ELEVATED_FLOAT, ELEVATED_HOVER,
        on ? "text-accent" : "text-ink-secondary hover:text-ink",
      )}
    >
      <SquareTerminal size={16} />
    </button>
  );
}

/** One command and the output that came back with it. */
export function TerminalBlock({ message }: { message: Message }) {
  const tool = message.tool;
  if (!tool) return null;
  const view = terminalView(tool);
  if (!view.command && !view.output && !view.note) return null;
  const failed = tool.ok === false;
  return (
    <div data-testid="terminal-io" data-mid={message.id} className="w-full max-w-[38rem] overflow-hidden rounded-xl border border-hairline/40 bg-inset font-mono text-[12px] leading-5">
      {view.note && <p className="px-3 py-2 text-ink-secondary">{view.note}</p>}
      {view.command && (
        <pre className="whitespace-pre-wrap break-words px-3 py-2 text-ink">
          <span className="text-ink-tertiary">$ </span>{view.command}
        </pre>
      )}
      {view.output && (
        <pre className={cn("max-h-64 overflow-auto whitespace-pre-wrap break-words border-t border-hairline/40 px-3 py-2", failed ? "text-danger" : "text-ink-secondary")}>{view.output}</pre>
      )}
    </div>
  );
}
