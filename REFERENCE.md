# Project Interrogate — Design Reference

## 1. Colour Palette (Hex Codes & Jobs)

| Token | Hex | Job |
|---|---|---|
| `canvas` | `#0f172a` | Primary Slate 900 background and main structural surface |
| `bed` | `#090e1a` | Recessed polygraph trace chamber and text input well |
| `rule` | `#1e293b` | 1px structural hairline dividers separating console panes |
| `rule-strong` | `#334155` | Interactive button borders and active tab underlines |
| `ink` | `#f1f5f9` | Primary dialogue text, active labels, and primary actions |
| `muted` | `#94a3b8` | Secondary labels, timestamps, and inactive navigation |
| `dim` | `#64748b` | Subtle metadata headers and placeholder text |
| `signal-ok` | `#22c55e` | Polygraph baseline trace (`<= 70`), armed state, nominal glyphs |
| `signal-alert` | `#ef4444` | Polygraph deception spike (`> 70`), live mic glyph, critical numerals |

## 2. Typography & Scale

Two typefaces only:
1. **UI Sans** (`system-ui, -apple-system, sans-serif`) — headings, dialogue transcript, briefing prose, action labels.
2. **Monospace** (`ui-monospace, SFMono-Regular, Menlo, monospace`) — numeric telemetry, timestamps, vector codes, case identifiers, and typed command prompts.

Exact type scale:
- `44px` (`line-height: 1`, tabular-nums, monospace): Live Stress Index numeral.
- `18px` (`line-height: 1.2`, sans, semibold, tracking `0.08em`): Console title (`PROJECT INTERROGATE`).
- `14px` (`line-height: 1.45`, sans): Interrogation transcript utterances and briefing body.
- `12px` (`line-height: 1.35`, sans/mono): Pane headings, control labels, timestamps, telemetry cells.
- `11px` (`line-height: 1.3`, mono): Uppercase field labels and single-line prompt cues.

## 3. Logo / Identity & Clear Space

- Identity mark: `PROJECT INTERROGATE` paired with `CASE // NX-0412` in the top-left console bar.
- Minimum clear space: `16px` vertical, `24px` horizontal padding from outer viewport edges.
- Alignment: Strict left-alignment across every header, table, empty state, and transcript row.

## 4. Five Things This Brand Must Never Do

1. Never use purple-to-blue gradients, radial glow backdrops, `backdrop-blur`, or floating shadowed cards.
2. Never place colored fills, tints, or pill backgrounds behind status words — apply `#22c55e` and `#ef4444` strictly to glyphs, text numerals, and the polygraph line.
3. Never introduce competing accent colors (no cyan, amber, or indigo UI elements).
4. Never center-align text blocks, empty states, or telemetry readouts.
5. Never render decorative meters without real underlying data or wrap dense single-line prompt rows onto two lines.

## 5. Reference Example Done Right

A full-viewport `#0f172a` forensic workstation split by `1px` `#1e293b` hairlines: top header bar with case ID and hairline tabs; left `7/12` chamber holding the flat `#090e1a` Recharts polygraph trace (axes and grid hidden, `#22c55e` transitioning via `#colorStress` to `#ef4444` above `70`) and a crisp `44px` tabular stress numeral; right `5/12` stenography log listing timestamped `INTERROGATOR` and `NEXUS` entries separated by hairline rules; bottom docked hardware control strip with `ARM SESSION`, `MIC`, `AUDIO`, and `RESET`.

