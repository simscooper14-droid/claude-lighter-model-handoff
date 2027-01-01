# lighter-model-handoff

A Claude Code mod that adds one short section to the main thread's system prompt: when it saves usage with no loss in quality, Claude hands self-contained pieces of work (big file sweeps, fact gathering, mechanical edits, reformatting) to an Opus, Sonnet or Haiku subagent, then checks the result. Judgment, final wording, creative and tricky work stay on the main model. `/handoffs` shows how many hand-offs happened this session.

It complements the model-picker skill, which picks the model for a whole thread or scheduled task.

## Install

```
/plugin marketplace add simscooper14-droid/claude-lighter-model-handoff
/plugin install lighter-model-handoff@claude-lighter-model-handoff
```

## Helper agents with fixed tool lists

`.claude/agents/` holds `reader` (Haiku: reads the files it is given; it can search only where Grep or Glob exist) and `worker` (Sonnet: local files and shell; no connector, messaging, device or browser tools). Their tool lists are enforced, but three things stay soft: Claude still chooses whether to use them; `worker` has a shell, which can reach the network and use any signed-in command line tool such as `git` or `gh`; and Sonnet work that needs connectors or reads outside text still runs without a fixed tool list.

Cloud project threads load them from every attached repository when a thread starts. The mod alone does not carry them, so a project needs this repository attached.

## Keeping CLAUDE.md in step

Edit the text in `hooks/register.ts`, never in `CLAUDE.md`.
Then run `node scripts/sync-claude-md.mjs` (CI fails if the two differ).

## Tests

`claude plugin test .` runs `hooks/handoff.test.ts`. `node --test test/*.test.mjs` drives the hooks with a stand-in engine (Node 22.18 or newer). CI runs both on every pull request.
