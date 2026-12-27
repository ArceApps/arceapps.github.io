---
title: "Grill-me tested: simple vs complex, with and without"
description: "I test grill-me on a simple task and a complex one, with and without the interview, comparing decisions, assumptions and rework to decide when to use it."
pubDate: 2026-12-27
lastmod: 2026-12-27
author: "ArceApps"
keywords: ["grill-me", "skills", "AI agents", "interview", "experiment"]
canonical: "https://arceapps.com/blog/grill-me-practical-experiment/"
heroImage: "/images/grill-me-practical-experiment.svg"
tags: ["IA", "Skills", "Grill Me", "Experimento"]
reference_id: "47dc3e62-d54e-411c-a96a-c784f509287a"
---

## What you will be able to decide

By the end of this article you will be able to decide, from an experiment you can repeat in about fifteen minutes, when a grill-me interview before asking an agent for code is worth it and when it is just friction. You will also get a copy-ready prompt, a minimal template for your own grill-me, and an honest comparison of the well-known skills that share that name, because they do not all do the same thing and one of them does not interview you about your plan at all.

The promise is deliberately modest. I am not going to prove that grill-me "works" in the abstract: I will show you what changed in two concrete tasks, one simple and one complex, when the agent asked questions before planning and when it asked nothing. If the result convinces you, try it on your next task. If not, you save yourself installing anything.

I have written about grill-me twice on this blog from the theory side: a [deep dive on the Socratic skill](/blog/grill-me-claude-skill-deep-dive/) and a [comparison with the Socratic method and spec-driven development](/blog/grill-me-sdd-adversarial-workflow-comparison/). Those explain what it is and where it fits. This one is different: it is the practical experiment. Same brief, same model, with and without the interview, counting decisions, assumptions and rework.

## The problem: the agent does not ask, it assumes

Anyone who works with coding agents knows the scene. You ask for a feature in two sentences, the agent replies with an impeccable plan or straight with code, and only when reviewing the result do you discover it interpreted something else: it exported every row instead of the filtered ones, added real-time collaboration nobody asked for, or resolved conflicts with a sophistication your product does not need. The failure is rarely in the code. It is in decisions made silently.

Grill-me attacks exactly that: before implementing, the agent interviews you. It asks about the branches of the decision tree, gives its recommendation for each question, and does not stop until the important decisions are closed by you, not assumed by it. The idea became popular with Matt Pocock's skill, but today several skills share the name with real differences between them, as you will see below.

The practical question is not whether interviewing sounds good, which it does, but what it costs and what it saves depending on the size of the task. On a simple task, eight questions can cost more than fixing the result. On a complex one, a single silently assumed decision can cost a rewrite. That is what I measured.

## The experiment: a reproducible protocol

Test date: 27 December 2026. I ran four sessions with the same agent model, in independent sessions with no tools, so none of them could look at code or prior context. Two tasks, each with and without grill-me, with the opening brief identical word for word within each pair.

Transparency about the setup, because it matters for reading the numbers: the interviewee was fictional. In the grill-me sessions, the agent itself played interviewer and answered as a fictional user using a sheet of canned answers prepared beforehand, revealing each fact only when a question touched it. The data in both tasks is invented and presented as fictional; there is no real project behind it. This does not reproduce a real human conversation — a human hesitates, changes their mind and sometimes answers badly — but it does isolate what I wanted to measure: which decisions the interview closes and which assumptions the agent swallows when nobody forces it to ask.

The tasks were these. The simple one: "Add a CSV export button to the task list screen of my web app. Tasks have a title, status, due date and tags." The complex one: "I want to add offline sync to my notes app: it should work without a connection on mobile and web, and when the connection returns everything should sync without losing data."

In the sessions without grill-me I asked for the implementation plan directly, with no questions. In the grill-me sessions, an interview one question at a time with a recommendation, until decisions were closed, and then the plan. In all four sessions I required a final log: number of questions, decisions closed before implementing or taken unilaterally, and assumptions made without asking. Afterwards I compared each no-interview plan against the fictional user's canned answers to count how many decisions would have to be reopened when reviewing the result. That is the rework that matters: not lines of code, but decisions that come back to the table.

## Simple task without grill-me: an impeccable plan, two surprises

Without an interview, the agent delivered a plan that looked very solid: button in the header, immediate download with no dialog, CSV in UTF-8 with BOM for Excel, comma separator, RFC 4180 escaping, ISO dates, tags joined with semicolons in one cell, filename with the date, button disabled when there are no tasks, generation on the client. Zero questions, nine declared assumptions and ten decisions taken unilaterally.

The problem appears when you compare it with what the fictional user actually wanted. First surprise: the plan exported only title, status, due date and tags, without the identifier. The user wanted the `id` too, because without it the export cannot be cross-referenced with anything. Second surprise, more expensive: the plan assumed the whole filtered set had to be exported even if there was server-side pagination, requesting the data from the backend if needed. The user had no pagination, a few hundred tasks at most, and did not want to touch the backend. The assumed decision pushed towards an extra request and possibly an endpoint; the real one was "generate the CSV on the client from what is already on screen".

Notice the pattern: the agent's assumptions were not stupid. They were reasonable, even professional. They just were not the user's. On a task like this, fixing them is cheap: add a column, remove a request. But it is already a second round that the two-sentence brief never announced.

## Simple task with grill-me: eight questions for one button

With the interview, the agent asked eight questions: export scope, columns, separator and encoding, filename, volume and pagination, permissions, where the CSV is generated, and what happens with an empty list. Each with its recommendation, and the fictional user effectively accepted every recommendation, because the canned answers matched the sensible option.

The resulting plan got right everything the no-interview plan had missed: it included the `id`, exported only what was filtered on screen, no pagination and no backend, button disabled with no tasks. Decisions reopened on review: zero. But the cost is also visible: eight exchanges for an export button. And even then eight assumptions remained unasked, minor but real: header row first, row order matching the screen, tags joined with semicolons, ISO dates, status as the visible text, filename date in local time, and no success message. The interview does not eliminate assumptions; it eliminates the ones the interviewer considers branches of the tree.

My reading of this pair: on the simple task, grill-me worked and still does not pay off in its full form. The rework avoided was worth minutes and the price was a whole interview. What does pay off is a short version: two or three questions about what changes the scope — what gets exported, which columns, is a backend needed — and then implement. The difference between "full interview" and "questions that change the work" is, for me, the main lesson of the experiment.

## Complex task without grill-me: the plan nobody asked for

Without an interview, the offline sync plan was impressive and disproportionate at the same time. Local-first architecture with SQLite on mobile and IndexedDB on web, an operations log with a hybrid logical clock, client-generated UUIDv7 identifiers, idempotent operations, per-field merging, three-way merging of the note body, conflict copies, tombstones purged after ninety days, attachments addressed by content hash, a thirty-day trash, rollout behind a feature flag and metrics from day one. Zero questions, nine assumptions, ten unilateral decisions.

Compare that with the fictional user: one person with several devices, text notes with small attachments, rare conflicts where last-write-wins per note with a saved copy is enough, a REST backend with Postgres and no websockets, sync on open and every few minutes, a maximum of ten thousand notes per account. The no-interview plan was not wrong in the abstract; it was the plan for a different product. It added archiving, pinning and tagging notes that nobody mentioned. It resolved conflicts per field and by text merging when the user accepted losing per whole note while keeping a copy. It designed for a vague volume of "thousands" without knowing the real limit. Each of those decisions, once implemented, is expensive to undo: the operations model and the conflict strategy are not changed with a patch.

Here rework is not measured in minutes. It is measured in weeks building infrastructure the product did not need, or in the uncomfortable conversation of discovering halfway through that sync "without losing data" meant something much simpler to the user than to the agent.

## Complex task with grill-me: ten questions that shrink the product

With the interview there were ten questions: individual or collaborative account, note content, conflict resolution, deletion, encryption, current backend, sync frequency, maximum volume, platforms, and migration of existing data. Ten decisions closed before planning, and the plan changed in nature: last-write-wins per note with a conflict copy, REST and Postgres with no websockets, no real time, no end-to-end encryption, a ten-thousand-note limit, automatic migration. There was still an operations queue, a sync cursor and idempotency, because the problem does require those, but the sophistication nobody had asked for disappeared.

Assumptions remained open too, and that should be said: maximum attachment size, how conflict copies are presented, whether the trash counts towards the limit, clock differences between devices when deciding the last write. The interview closed the product decisions and left several detail ones open. Even so, decisions reopened when reviewing the plan were zero where it matters: scope, conflicts, backend and volume matched what the user wanted.

The comparison with the simple task is what produces the verdict. Ten questions on the complex task bought the shrinking of an entire product. Eight questions on the simple one bought one column and avoided one request. The cost of the interview is similar; the value depends on how many irreversible or expensive decisions the brief is hiding.

## The numbers, without extrapolating

| Session | Questions | Decisions closed first | Unasked assumptions | Decisions to reopen |
| --- | ---: | ---: | ---: | ---: |
| Simple without grill-me | 0 | 0 | 9 | 2 |
| Simple with grill-me | 8 | 8 | 8 | 0 |
| Complex without grill-me | 0 | 0 | 9 | 4 or more |
| Complex with grill-me | 10 | 10 | 10 | 0 where it matters |

Two honest observations about these numbers. First: the number of assumptions does not drop with the interview, it moves. Without grill-me the agent assumes product decisions; with grill-me it assumes implementation details. The interview does not produce total certainty, it produces cheaper assumptions. Second: this is an experiment with a fictional interviewee and reasonable canned answers. With a real human, some answers would be "I don't know" and the interview would have to decide what to do with that, which is exactly where the well-known skills differ.

## The well-known grill-me skills, and how they differ

I checked the originals before citing them, consulted on 27 December 2026. There are more variants than these, but these four represent the range well.

The best known is [Matt Pocock's](https://github.com/mattpocock/skills), MIT licensed. His `grill-me` is really a minimal front door: a file with `disable-model-invocation: true` — the agent cannot activate it on its own, you invoke it — that launches the companion `grilling` skill, where the method lives. That method works the plan as a decision tree in rounds: each round asks the whole "frontier", the decisions whose prerequisites are already settled, numbered and each with its recommended answer, and waits for your answers before the next round. It writes no files and needs no repository. Its documentation is at [aihero.dev](https://www.aihero.dev/skills-grill-me). Careful when installing: `grill-me` alone does nothing without `grilling`; install them together, for example with `npx skills@latest add mattpocock/skills` choosing both, or as a plugin depending on your agent.

[satya-janghu's](https://github.com/satya-janghu/agent-skills), also MIT, changes the rhythm: one question at a time, drilling into the answer you just gave before jumping to another branch, with question lenses such as the pre-mortem or reversibility. And it adds something Pocock's does not: when the session converges, before implementing, it writes a distilled log of the session to `.grill/<slug>.md`, with conclusions and reasoning, not the transcript. Install it with `npx skills add https://github.com/satya-janghu/agent-skills --skill grill-me`. If your decisions need to survive the conversation, that log is its argument.

[percentping's](https://skillmd.com/skills/percentping/grill-me.md) aims elsewhere: it interviews about a plan, spec or ticket and ends with an ambiguity report per dimension — goals, acceptance, boundaries, alternatives and assumptions — with a qualitative score and an exit gate: if aggregate ambiguity exceeds the threshold, you do not move on to implementation. It is the option closest to a quality gate for specifications. I could not verify a clear licence on its listing when I checked, so review that before adopting it in a project where licensing matters.

And the homonym warning: [joshuawheelock's](https://github.com/joshuawheelock/grill-me), MIT, does not interview you about your plan. It quizzes you on your own code: it picks a file, asks how that part of the system behaves and grades your answer against the implementation, so that delegating code does not mean stopping understanding it. A good idea with the same name. If you install "grill-me" without checking the author, you may end up with a surprise exam instead of a design interview.

The practical difference between the first three is rhythm and artefact. Frontier rounds if you want to see the whole map and answer in a block. One question at a time if you prefer to go deep and let each answer reorient the next. An ambiguity report if what you need is an objective gate before dispatching work to another agent. And a written log if the decision must live in the repository.

## Build your own grill-me? Yes, if you know what to change

My answer after the experiment: building your own makes sense, but not to reinvent the interview — to fix three things generic skills do not know about you. First, the entry threshold: when to interview and when not. In my workflow, a simple reversible task does not get a full interview; it gets at most three questions that change the scope. A task with expensive or irreversible decisions gets the full interview. Second, where the result lives: in a spec document, in a log in the repository, or nowhere because the conversation is enough. Third, the closing: what "decisions closed" means in your project and who signs off before implementing.

If you are not going to change any of those three things, install Pocock's or satya-janghu's and do not maintain a copy. A home-grown skill nobody updates ages worse than a maintained third-party one. If you are going to change them, the minimal template is short. This is what I would put in it, and why:

```markdown
---
name: grill-me
description: Interview before implementing when the task hides expensive or irreversible decisions.
disable-model-invocation: true
---

# Grill-me

Before planning or writing code, interview the user about [the task].

## When to interview
- Simple, reversible task: at most 3 questions, only those that change the scope.
- Task with expensive, irreversible or product decisions: full interview.
- If the answer can be found by reading code or docs, find it; do not ask.

## How to ask
- One question at a time. [Or frontier rounds if you prefer answering in a block.]
- Every question carries your recommended answer and one sentence on why.
- Drill into the answer received before changing branch.
- If the user does not know, propose the reversible option and mark it provisional.

## Closing
- Stop when product decisions are closed; implementation details are yours to
  assume, and you declare them as assumptions.
- Summarise the closed decisions and the assumptions you are making. Wait for confirmation.
- Save the summary to [docs/decisions/<slug>.md | the spec | nowhere].
- Do not implement until the user confirms the summary.
```

Every line answers something seen in the experiment. The entry threshold exists because eight questions for one button is friction. The recommendation per question exists because answering from a blank page is slow, and because in the sessions the recommendation was usually the answer the user wanted, which turns the interview into confirm-or-correct, far faster than inventing. Declaring assumptions at the close exists because the interview does not eliminate them: it moves them to details, and it is better to see them written than to discover them in review. And saving the summary exists because a decision closed in a chat nobody can retrieve gets reopened in the next session.

On one question at a time versus rounds: in the experiment I used one at a time and it worked well for going deep, but it consumes turns. Pocock's frontier rounds fit better if you answer in a block and want to see how many decisions remain. Choose by your patience, not by fashion: the interview you abandon halfway closes nothing.

## Try it yourself in fifteen minutes

Here is the copy-ready prompt to repeat the experiment with your task, installing nothing. Replace the placeholder and paste it into your agent:

```text
Before planning or writing code, run a grill-me interview with me about this task:
[describe your task in two or three sentences]

Rules:
- One question at a time, with your recommended answer and one sentence on why.
- Ask only about decisions that change the scope, the product or the cost of undoing.
- If something can be found by reading the code or the docs, find it yourself.
- When the important decisions are closed, summarise: closed decisions,
  assumptions you are making without asking, and what is out of scope.
- Do not implement until I confirm that summary.
```

And to compare, open another session and ask for the plan directly with the same brief, no interview. Count questions, declared assumptions and decisions you would have to reopen in each plan. If the no-interview plan gets everything right, your task did not need grill-me. If it reopens expensive decisions, you now know which kind of task to invoke it for.

Permissions and costs, which practical articles should state: an interview skill is just instructions in a `SKILL.md` file; it grants no access your agent does not already have. The real cost is time and conversation tokens: in the experiment, eight and ten questions respectively. Always read the `SKILL.md` before installing a third-party skill, and be wary of ones bundling scripts you do not need for interviewing.

## Verdict: when yes and when no

Use the full grill-me when the brief hides product, architecture or irreversible decisions: sync, permissions, data model, what is in and what is out. There, ten questions are cheap compared with building the wrong product. Use the short version, two or three scope questions, on simple tasks with some real ambiguity. Do not use it when the task is mechanical, reversible and the result is fixed in minutes: there the interview costs more than the error.

Install a known one or build your own? Install Pocock's if you want rounds and zero artefacts, satya-janghu's if you want a written log and drilling answer by answer, and look at percentping's if your problem is spec quality before dispatching agents. Build your own only if you are going to fix your entry threshold, your log location and your closing criterion; in that case the template above is enough to start, and you will tune it with every session that runs long or short.

The line I take from the experiment is this: the agent without an interview does not make bad plans, it makes plans for a different product with total confidence. Grill-me does not make it smarter; it forces the decisions to be yours before they become code.

## References

- Matt Pocock, `grill-me` and `grilling` skills (MIT): https://github.com/mattpocock/skills and documentation at https://www.aihero.dev/skills-grill-me
- satya-janghu, `grill-me` skill with a log in `.grill/` (MIT): https://github.com/satya-janghu/agent-skills
- percentping, `grill-me` skill with a per-dimension ambiguity report: https://skillmd.com/skills/percentping/grill-me.md
- joshuawheelock, `grill-me` skill that quizzes you on your code (MIT): https://github.com/joshuawheelock/grill-me
- On this blog: [grill-me deep dive](/blog/grill-me-claude-skill-deep-dive/) and [grill-me versus SDD](/blog/grill-me-sdd-adversarial-workflow-comparison/)
