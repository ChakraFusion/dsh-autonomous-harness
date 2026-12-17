---
name: grill-me
description: A relentless interview to sharpen a plan or design.
license: MIT
metadata:
  origin: mattpocock/skills
  upstream: "skills/productivity/grill-me + grilling @ 85f83d3 (grill-me only delegated to grilling; its text is inlined here)"
---

# Grill Me

> **In DSH:** run this only with the user present; it is how the planning phase finds every nuance before the
> unattended run (AGENTS.md, "Autonomy after planning"). Look facts up yourself (read, grep, web) before asking the
> user about anything the code or docs can answer. No emojis. Besides the design tree, the frontier always holds:
> - **Key points:** confirm each binding outcome and constraint in the user's words (K1…Kn).
> - **Contradictions:** every conflict between key points, between key points and the code or environment, and
>   between planned tasks, put to the user with your recommended resolution.
> - **Delegation:** confirm that what is not a key point (architecture, the "how") is yours to decide.
> - **Pre-approved actions:** every destructive or outward action the run may need (delete, push, publish, spend,
>   credentials); the run never takes one that is not approved here.
> The frontier is empty only when all four are settled.

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision
branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions
you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round: number each
question and give your recommended answer. Then wait for the user's answers before the next round.

Format a round like so:

```
**Q1 - <question title>**: <question body, might be multiple paragraphs, including multiple choices>
Recommended: <your recommended answer>

---

**Q2 - <question title>**: <question body, might be multiple paragraphs, including multiple choices>
Recommended: <your recommended answer>
```

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that
depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question
still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (files,
tools, the web), look it up yourself before asking; don't ask the user for anything you could look up yourself.
Only the questions downstream of an open lookup wait for it; ask the rest of the frontier now. The _decisions_ are the user's: put each to them and wait.

The session is done when the frontier is empty: every branch of the design tree visited, nothing left silently
assumed. Do not act on it until the user confirms you have reached a shared understanding.
