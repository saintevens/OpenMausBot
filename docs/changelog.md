# Changelog

Changes on this fork of OpenMausBot, on top of `c02f615769dfce9468d0ef84b2b26bee1ecacd49` (0.1.206).

## 2026-12-14

### Grok-style actions

A bot on an OpenAI-compatible model, including Gemini, keeps Grok Bot's choice: Read-only, Auto-review, or Run everything. A tool can be set to Auto-review, Needs approval, Blocked, or Always allow. Every chat of the bot follows that choice. The older Ask and Full access levels stay for other engines, and for a bot that has no policy yet.

Auto-review runs reads, edits, and ordinary commands. It asks before a destructive command, a send, or a tool it does not know.

### Conversation id

Each conversation keeps `conversationId`, the same UUID as its thread. An existing chat is filled in on load. A later handoff to Cursor or Grok Bot can use that id.

### Terminal transcript

The chat header has a terminal button. Turn it on and this bot's conversation shows the commands typed into the coding terminal. Turn it off and they hide again. The choice is kept on this computer for that bot. A command's own text result shows under the command. The cloud terminal reports that the keys were typed, not what the screen printed, so those lines show the command alone.

### Image models

Asking Gemini's image model (Nano Banana) for a picture no longer fails with "Unhandled generated data mime type: image/jpeg". That model draws on Gemini's image API, and the picture shows in the chat. Ordinary chat models stay on the chat endpoint.

### Thought tokens

Gemini's OpenAI-compatible endpoint puts thought tokens in `total_tokens` and leaves them out of `completion_tokens`. The ledger and the spend caps now count that gap as output, so those tokens are no longer invisible to the caps.
