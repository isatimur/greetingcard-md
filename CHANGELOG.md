# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-04

First release.

### Added

- Agent skill `greetingcard-md` for Claude Code, Cursor, Codex and other agents. The skill asks for the words, writes a Markdown card file, validates it, shows theme previews and renders the card.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `pdf` and `themes`.
- Half-fold cards (one sheet, both sides) and quarter-fold cards (one sheet, one side, top row turned 180 degrees) on A4 and US Letter, with a 10 mm border and fold marks.
- Five themes: `botanica`, `riso`, `washi`, `deco` and `collage`. The theme draws the front art from the occasion.
- Right-to-left cards for Arabic, Hebrew, Persian and Urdu mirror the fold. All user text is escaped.
- A print check that measures page count, sheet size, panel positions, fold marks, rotation and the safe area for every example, theme, paper and fold.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/greetingcard-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/greetingcard-md/releases/tag/v0.1.0
