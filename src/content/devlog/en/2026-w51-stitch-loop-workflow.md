---
title: "2026 W51: Integrating Stitch Loop in ArceApps"
description: "Documenting the real integration of Stitch Loop in ArceApps/web-portfolio: three initial loops, repo skills, and CI validation."
pubDate: 2026-12-14
lastmod: 2026-12-14
author: "ArceApps"
keywords: ["Stitch Loop", "ArceApps", "devlog", "AI agents", "web-portfolio"]
canonical: "https://arceapps.com/devlog/2026-w51-stitch-loop-workflow/"
heroImage: "/images/devlog/2026-w51-stitch-loop-workflow.webp"
tags: ["devlog", "Stitch Loop", "ArceApps", "AI", "Automation", "Astro", "CI/CD"]
draft: false
reference_id: "7e3b9d42-1a8c-4e5f-b204-9f6c3d8a7e15"
---

## Why add a continuous layer to a repository that already had agents

`ArceApps/web-portfolio` was not starting from scratch when it came to automation or AI-assisted workflows. Over the past year we built a fairly disciplined foundation inside the repo itself: an `AGENTS.md` file setting tone and editorial rules, bot definitions under `agents/bots/`, editorial skills in `agents/skills/`, commands in `.opencode/commands/`, and a validation pipeline in `.github/workflows/content-ci.yml`.

Still, one piece continued to depend almost entirely on me remembering to start a manual session: **ongoing technical quality monitoring for the portfolio** (accessibility, performance, and security) plus a clean way to dispatch asynchronous tasks without rebuilding context every time.

On **December 14, 2026**, we connected [Stitch Loop](https://stitch.google.com/loop) to `ArceApps/web-portfolio`. This devlog documents strictly the verifiable facts of that initial integration: what was connected, how the first three loops were configured, how Stitch Loop coexists with the existing repository conventions, and the first real task executed through it. If you want the broader overview of the tool and how it compares to alternatives, see the companion post [Stitch Loop: Guide to Continuous Agents for Indie Projects](/blog/stitch-loop-guide/).

---

## Starting point: the agentic setup already living in the repo

Before wiring up an external tool, it helps to be crystal clear about the contract already enforced in the repository, because any new agent needs to honor it rather than duplicate or contradict it.

In `ArceApps/web-portfolio` (built with Astro 5, strict TypeScript, Tailwind CSS v4, and `pnpm`), four clear layers were already in place:

1. **Source of truth in `AGENTS.md`:** defines the indie philosophy of the site (no corporate jargon), the mandatory **Prior Art** rule (search and link related content before publishing new pieces), the `1200×630` WebP cover requirement in `public/images/`, symmetric bilingual content (`src/content/<collection>/es/` and `en/`), and activity logs under `agents/bitácora/`.
2. **Bot role definitions in `agents/bots/`:** specialized profiles (`bot_Sentinel.md`, `bot_Palette.md`, `bot_Bolt.md`, `bot_Scribe.md`, `bot_Curator.md`, and `bot_Tester.md`) separating security/QA, design/UX, performance, writing, curation, and testing concerns.
3. **Editorial skills and commands:** `agents/skills/write-blog/SKILL.md`, `agents/skills/write-devlog/SKILL.md`, and `agents/skills/write-blog-seo/SKILL.md`, paired with `.opencode/commands/` (`write-blog.md`, `write-devlog.md`, and `write-blog-seo.md`).
4. **Automated local and CI verification:**
   - `pnpm test`, running Vitest including `src/i18n-parity-check.test.ts` (backed by `scripts/i18n-parity-check.ts`) to block builds if a bilingual pair shares a `reference_id` with mismatched filenames.
   - `pnpm build`, running `prebuild` (`scripts/generate-series-covers.ts` and `scripts/generate-og-images.ts`), validating every frontmatter block against Zod schemas in `src/content/config.ts`, and emitting the static site to `dist/`.
   - `.github/workflows/content-ci.yml`, triggered on every `pull_request` targeting `main`, running `pnpm test`, scheduled blog release Python tests (`scripts/tests/test_*_blog.py`), smoke-test syntax checks, `pnpm build`, and **Playwright Visual QA** across ES/EN, mobile/desktop, and light/dark themes.

This builds directly on earlier milestones recorded in the devlog, including [GitHub and cron skills in mydevbot](/devlog/2026-03-06-mydevbot-github-cron-skills/), [the portfolio public mirror pipeline](/devlog/2026-w39-portfolio-mirror-pipeline/), and [our research on agent supervision with Coucou](/devlog/2026-w44-coucou-agent-supervision/). The question when adding Stitch Loop was straightforward: how do we layer it on top of this setup without breaking existing rules or giving up control of `main`?

---

## What we connected in Stitch Loop on 2026-12-14

The initial Stitch Loop workspace setup was intentionally scoped to two real context sources:

- **GitHub repository:** `ArceApps/web-portfolio`, targeting the `main` base branch.
- **Public site context:** `https://arceapps.com`, giving the workspace awareness of the live portfolio alongside its source code.

![Editorial diagram of Stitch Loop integration with ArceApps/web-portfolio skills and CI](/images/devlog/stitch-loop-arceapps-pipeline-en.svg)

*Editorial diagram of the integration configured on 2026-12-14 in `ArceApps/web-portfolio`. Explanatory architecture diagram, not a product screenshot.*

---

## The three initial loops—and why they run in `CREATE_SUGGESTIONS` mode

Instead of turning on aggressive automation on day one, we configured **three initial loops**, all in **`CREATE_SUGGESTIONS`** mode. In this mode, each loop investigates the repository, produces prioritized findings, and proposes evaluated solutions, then **waits for explicit human approval before editing code or opening a Pull Request**.

The three tracks map directly to the portfolio's core technical priorities:

1. **Ensure Web Accessibility:** continuous web accessibility auditing against WCAG 2.2 criteria across frontend/UI components (light/dark contrast, keyboard navigation, semantics, and ARIA labels).
2. **Optimize System Performance:** monitoring latency, I/O patterns, payload sizes, and avoidable recomputation in static generation and page delivery.
3. **Harden Application Security:** ongoing review of dependencies, secret hygiene, input validation, project configuration, and CI/CD workflow permissions.

Starting in `CREATE_SUGGESTIONS` is a pragmatic maintenance choice. It lets us verify whether the findings carry concrete evidence against our Astro codebase and whether proposed fixes align with repository conventions before considering automated PR creation from those loops.

---

## The contract protecting the repo: schemas, parity, and CI

A practical lesson when onboarding any coding agent to an existing project is distinguishing rules enforced by code from rules that only live in prose.

In `ArceApps/web-portfolio`, `src/content/config.ts` acts as a hard gate during `pnpm build`. One real detail worth noting is the difference between our two editorial collections:

```ts
// Actual excerpt from src/content/config.ts
const blogCollection = defineCollection({
  schema: z.object({
    title: z.string().max(100),
    description: z.string().min(80).max(300),
    pubDate: z.coerce.date(),
    lastmod: z.coerce.date(),
    author: z.string().default('ArceApps'),
    keywords: z.array(z.string()).min(3).max(8),
    // ...
  }),
});

const devlogCollection = defineCollection({
  schema: z.object({
    title: z.string().max(100),
    description: z.string().min(80).max(300),
    pubDate: z.coerce.date(),
    lastmod: z.coerce.date(),
    author: z.string().default('ArceApps'),
    keywords: z.array(z.string()).min(3).max(5),
    // ...
  }),
});
```

Notice `keywords`: while `blogCollection` allows 3 to 8 items, `devlogCollection` caps them at **5**. Meanwhile, `scripts/i18n-parity-check.ts` scans `reference_id` directly from raw Markdown files across both `blog` and `devlog` to guarantee no bilingual pair diverges in filename.

Having these invariants enforced by Zod and Vitest—rather than Markdown prose alone—gives Stitch Loop objective, immediate feedback during a Coding Task: a future `pubDate` relative to `Europe/Madrid` (`src/utils/publishing.ts`) silently omits the route from `dist/`; a devlog with 6 keywords stops the build; mismatched ES/EN filenames sharing a `reference_id` fail `pnpm test`.

---

## First real integration case: these two publications

The first real task dispatched after connecting the workspace was not a blind production code edit, but a concrete, verifiable request from Stitch Loop chat:

1. **Author two new bilingual publications (ES and EN):**
   - The technical guide on Stitch Loop (`src/content/blog/es/stitch-loop-guide.md` and `en/stitch-loop-guide.md`).
   - This devlog documenting the actual integration (`src/content/devlog/es/2026-w51-stitch-loop-workflow.md` and `en/2026-w51-stitch-loop-workflow.md`).
2. **Strictly follow existing skills without modifying them yet:**
   - Adhere to `AGENTS.md`, `agents/skills/write-blog/SKILL.md`, `agents/skills/write-devlog/SKILL.md`, and `agents/skills/write-blog-seo/SKILL.md`.
   - Leave `agents/skills/` and `.opencode/commands/` completely untouched so proposed skill improvements can be audited and reviewed separately first.
3. **Deliver assets and full verification:**
   - `1200×630` WebP covers in `public/images/` and localized ES/EN SVG diagrams.
   - Activity log entry in `agents/bitácora/2026-12-14-stitch-loop-blog-devlog.md`.
   - Full verification with `pnpm test`, `pnpm build`, confirming all 4 rendered routes in `dist/`, and passing the `write-blog-seo` audit.

This first task serves as a clean end-to-end check: confirming Stitch Loop respects existing repo rules, honors explicit boundaries ("do not touch skills yet"), runs local verification, and lands a Pull Request checked by `content-ci.yml`.

---

## Deliberate boundaries and what has NOT changed yet

To keep this log strictly factual, it is worth stating both what is live and what has **not** happened yet:

- **No edits to `agents/skills/` or `.opencode/commands/`:** skill improvement proposals are being audited separately before changing any editorial rules.
- **No automated code writes from the three loops:** Accessibility, Performance, and Security all run in `CREATE_SUGGESTIONS`. Any code change resulting from those loops requires explicit approval first.
- **No fabricated baseline metrics:** because `2026-12-14` is day one of the integration, there is no weekly history of resolved findings or measured time savings yet; those observations belong in future entries once real cycles have run.

---

## Next steps

With the repository connected, the three loops active in suggestion mode, and this first editorial PR verified by `pnpm test`, `pnpm build`, and `content-ci.yml`, three concrete next steps follow:

1. **Review the first real findings** surfaced by the Accessibility (WCAG 2.2), Performance, and Security loops on `ArceApps/web-portfolio`, checking evidence quality and proposed solutions before greenlighting any code change.
2. **Audit and review improvements to `agents/skills/`** (such as aligning cross-checks between `write-blog`, `write-devlog`, and `write-blog-seo`) in a dedicated PR once proposals are approved.
3. **Decide with real evidence** whether any loop earns promotion from `CREATE_SUGGESTIONS` to PR-awaiting-review mode, or whether keeping discovery and code strictly separated works better here.

---

## References

- **Stitch Loop:** [stitch.google.com/loop](https://stitch.google.com/loop) — workspace connected to `ArceApps/web-portfolio`.
- **Verified repository & pipeline files:** `ArceApps/web-portfolio` (`AGENTS.md`, `src/content/config.ts`, `scripts/i18n-parity-check.ts`, `src/i18n-parity-check.test.ts`, `.github/workflows/content-ci.yml`).
- **Companion blog guide:** [Stitch Loop: Guide to Continuous Agents for Indie Projects](/blog/stitch-loop-guide/).
- **Related ArceApps devlogs:**
  - [Coucou: Supervising Agents Without Leaving the Editor](/devlog/2026-w44-coucou-agent-supervision/)
  - [Teaching mydevbot to Code: GitHub, Cron, and Skills](/devlog/2026-03-06-mydevbot-github-cron-skills/)
  - [Portfolio Public Mirror Pipeline](/devlog/2026-w39-portfolio-mirror-pipeline/)
- **W3C WCAG 2.2:** [w3.org/TR/WCAG22/](https://www.w3.org/TR/WCAG22/) — reference standard for the web accessibility loop.
