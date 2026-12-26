---
title: "PuzzleHub: building Color Flood"
description: "Designing a rectangular puzzle, a verifiable winning sequence and shared game history to bring Color Flood into the PuzzleHub Android collection."
pubDate: 2026-12-26
lastmod: 2026-12-26
author: "ArceApps"
keywords: ["PuzzleHub", "Color Flood", "Kotlin", "Android", "algorithms"]
canonical: "https://arceapps.com/devlog/2026-w52-puzzlehub-color-flood/"
heroImage: "/images/devlog/puzzlehub-color-flood/cover-en.webp"
tags: ["PuzzleHub", "Android", "Kotlin", "devlog"]
draft: true
reference_id: "d3dd7a9b-0d8a-4efb-9258-382e8cec4b52"
---

<!-- Draft: verified emulator screenshots; do not publish yet. -->

When I brought [Numberlink into PuzzleHub](/devlog/2026-w36-puzzlehub-numberlink-game-fifteen/), I learned that a new puzzle's trickiest part is not necessarily its algorithm. It is making the game fit everything that already works. Color Flood raises that question again, with a rule set simple enough to explain in two sentences. That simplicity is precisely why the rest of the experience deserves the same care.

This is a development diary, not a launch announcement. The initial engine and integration are in a development preview; the local device and statistics tests passed, while account sync and release validation remain pending. If you want to understand the gameplay first, there is also a [Color Flood strategy guide](/blog/color-flood-puzzlehub-strategy/).

## Start with a rectangle

A small square board leaves too much unused space on a phone. The initial eight-column, ten-row prototype felt too small. The new minimum is **10×12**, with exactly four selectable sizes: 10×12, 12×15, 14×18 and 16×20. The retired size no longer appears in the new-game selector. Size and difficulty should be independent. A large four-color board can be easier than a smaller six-color board with fewer moves.

It would have been tempting to reuse our existing grid engine. But that model represents square puzzles with individually editable cells. In Color Flood, a turn is a single action on an entire region. Extending the generic model with exceptions for this game would complicate all the puzzles depending on it.

The new rules therefore have their own rectangular model. Catalog, menus, stats and persistence still use shared components. The aim is to isolate what actually differs, not to duplicate the application.

## The algorithm: a connected component

The board is a row-major list of color indices. Its first cell, the top-left corner, marks the component the player controls. On every turn we traverse orthogonally adjacent cells of that color. Recoloring those cells to the chosen color means that touching cells of the new color now join the same connected component.

A tiny case gives us an exact contract without screenshots or assumptions:

```text
Start          Choose 1       Choose 2
0 1 2          1 1 2          2 2 2
0 1 2    →     1 1 2    →     2 2 2
2 2 2          2 2 2          2 2 2
```

This example makes two different decisions clear. A player can choose a different color without expanding the region: it is legal, but may be costly. Choosing the color currently controlled does not spend a move. Victory takes precedence over exhaustion: a uniform board on the final allowed move is a win.

Keeping these rules in domain functions makes them independent of Compose, the timer and animations.

## A board must have a certified solution

Generating colorful cells is easy. Giving players a reasonable move budget is not. An arbitrary limit can create impossible games. To avoid that, every board in the initial implementation carries a constructive sequence of colors that ends with a uniform grid.

The reference strategy chooses the greatest immediate expansion each turn. If unflooded cells remain, at least one frontier color must exist. Choosing a color that expands the component therefore guarantees termination: the number of connected cells never decreases.

The sequence length is an **upper bound**, not an optimal solution. The move budget adds a calibrated margin based on difficulty and size. For harder boards, a two-move policy and a bounded beam search are also tried, retaining the shortest certified sequence found. A hint attempts to certify a sequence within the remaining budget, using the constructive strategy first and a bounded beam search when needed. A search that finds no certificate does not prove that the position is impossible. A heuristic should not make a claim the algorithm cannot support.

A generator receives seed, size and difficulty to reproduce a particular board. Its explicit xorshift32 stream avoids relying on hidden UI random state and makes comparison with a reference implementation possible.

## Calibration rather than guesswork

I reran 150 seeds for each of sixteen active size-and-difficulty combinations: **2,400 boards**. The first corpus had 3,000 boards, of which 600 belonged to the retired size. The retained sixteen profiles exactly match the earlier non-timing metrics. The independent simulation compared a policy choosing an expanding frontier color at random, one maximizing immediate capture and one looking ahead by a second move. Every winning certificate was replayed cell by cell. The development version uses four, five, six and seven colors. Margins increase with board size only when the simulation indicates that they need to.

For the new 10×12 starting board the sample's median move budgets were 21, 22, 19 and 20. Similar move budgets do not mean equivalent difficulty: the number of colors and quality of the sequence needed differ. The margins were +8, +5, +2 and +0 moves above the certificate. The resulting limit depends on the board, rather than a fixed move-count table.

These are not statistics from human players or timings on a phone. They come from artificial policies in a reference simulation, to detect profiles that are too generous or too demanding before device testing, not to replace that testing.

## Saving, statistics and undo

PuzzleHub already has a history and statistics system; building another one just for Color Flood would create unnecessary debt. The development implementation uses the shared play journal and saved-board storage. The starting grid and move transcript reconstruct the same game after closing and reopening it. Records are compared by board size using the same journal. The undone move branch is retained as well.

This distinction matters: time and hints cannot be inferred merely from current colors. The board describes the physical position; its history describes how the player arrived there. A consumed hint and elapsed time remain part of the attempt even when a move is undone.

When a game finishes, its result goes through the mechanism that feeds the other puzzles' statistics. Preventing duplicate result registration is particularly important if the app closes during a victory celebration.

## Color must not be the only language

An interface relying only on hue excludes players who have trouble distinguishing colors. The development view pairs up to seven colors with distinct symbols and accessible labels. Symbols appear on both board cells and palette controls, while color changes animate as the connected region expands.

On a phone, the goal is square cells within the rectangular board, large controls and a clear move counter. A tablet should respect the same geometry without stretching the grid or wasting useful space.

## What Android testing revealed

The first development APK built and completed an instrumented game, but a screenshot revealed that the color buttons were below the fold on a phone. We changed the layout so the board uses only the remaining height, with one palette row for four or five colors and two for six or seven.

![The ten-column, twelve-row Expert board, shown in Spanish](/images/devlog/puzzlehub-color-flood/es-expert-10x12.webp)

*Authentic screenshot from the earlier Android 37 phone validation; the retained board's geometry is unchanged.*

The preceding APK passed nine engine tests and the complete instrumented playthrough in phone portrait and simulated tablet landscape. After removing the smallest size, the final APK compiled successfully and passed ten Kotlin tests. Three instrumented phone tests, two simulated landscape tablet tests, and a fresh Spanish-language phone journey passed. This covered actual catalog navigation, all four selectable sizes, the 10×12 default, and the complete board and color controls at Expert difficulty. The test plays a valid sequence, undoes a move, recreates the game model, restores redo and finishes without hints. The shared journal records one win and the completion screen shows a new record.



All four retained board sizes were also exercised at Expert difficulty, with seven colors, on both phone and simulated tablet. The test checks the entire board and each control's bounds, not merely partial visibility, and verifies the grid's aspect ratio. The largest board exposed a limitation in font glyphs, which could clip in small cells. We replaced them with centered vector shapes without changing accessible descriptions.

![The 16 by 20 Expert board on a simulated tablet with all seven color controls](/images/devlog/puzzlehub-color-flood/en-expert-16x20.webp)

## What still needs to be demonstrated

Before announcing the game, human playtesting must refine difficulty, while full navigation, accessibility and authenticated synchronization still need checking. Emulator success is not a substitute for testing physical devices. The game is not yet available in the store.

The development catalog keeps this game separate from the published collection and does not change the existing daily rotation. That boundary makes it possible to validate a design without presenting development work as a release.

## References

- [Flood: rules from Simon Tatham’s puzzle collection](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/doc/flood.html).
- [Numberlink: how the fifteenth game fitted the catalog](/devlog/2026-w36-puzzlehub-numberlink-game-fifteen/).
- [PuzzleHub: the puzzle collection](/apps/puzzlehub/).
- [Color Flood: choose each move carefully](/blog/color-flood-puzzlehub-strategy/).
