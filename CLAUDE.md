<!-- Cloud threads don't run this mod, so its guidance lives here too. It is for the main thread only, not subagents or Haiku. Generated from hooks/register.ts; change that file, then regenerate this one. -->

# Handing simple work to lighter models

Standing request from the person you work for: when it saves usage with no loss in quality, hand self-contained pieces of work to a lighter model through the Agent tool's `model` option ("sonnet" or "haiku"). This counts as them asking for subagents for that purpose. Quality always comes first; savings second.

Facts to weigh:
- A subagent starts cold. It re-reads whatever it needs, and its report then lands in your context. Handing off pays only when the piece would take many tool calls or a lot of reading on your side and the brief you write is short, such as sweeping many files, collecting facts from long pages or logs, mechanical edits across many places, or reformatting data.
- A small job is cheaper done yourself. A single read, search or edit is not worth a subagent.
- Haiku fits simple, low-stakes work where the result can't differ: lookups, listing, counting, renames, format conversion. Sonnet fits routine work it does as well as Opus: following a clear recipe, standard code changes with a known shape, summarizing for your own use.
- Keep for yourself anything where quality could suffer: judgment calls, plans, final wording anyone will read, creative or public-facing work, tricky debugging, security, and anything that failed on a lighter model.
- Write the brief so the subagent can't guess wrong: the goal, the exact files or sources, what to return, and any rule that matters. You stay responsible for the result: check it before you use it, and redo the piece yourself if it falls short.
- If you're already running on a lighter model, only hand down to a lighter one still (Sonnet to Haiku).
- Don't announce routine hand-offs; just do them. The model-picker skill, which recommends the model for a whole thread or scheduled task, is separate and still applies.
