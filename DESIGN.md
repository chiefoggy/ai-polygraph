# Project Interrogate — Design System

## 1. Colour Tokens (Named by Job)

- `bg-canvas`: `#0f172a`
- `bg-bed`: `#090e1a`
- `border-hairline`: `#1e293b`
- `border-control`: `#334155`
- `ink-primary`: `#f1f5f9`
- `ink-muted`: `#94a3b8`
- `ink-dim`: `#64748b`
- `accent-nominal`: `#22c55e`
- `accent-critical`: `#ef4444`

## 2. Type Scale & Faces

| Role | Face | Size | Line Height | Weight |
|---|---|---|---|---|
| Stress Readout | Monospace (`tabular-nums`) | `44px` | `1.0` | `700` |
| Console Title | Sans | `18px` | `1.2` | `600` |
| Transcript Body | Sans | `14px` | `1.45` | `400` |
| Pane Header / Control | Sans / Monospace | `12px` | `1.35` | `600` |
| Telemetry Key / Cue | Monospace | `11px` | `1.3` | `500` |

## 3. Spacing Scale

Reuse strictly: `4px`, `8px`, `12px`, `16px`, `20px`, `24px`.

## 4. Components & Responsibilities

- `App.jsx`: Top hairline console bar and view routing (`Polygraph Room` vs `Case Dossier`).
- `PolygraphView.jsx`: Full-frame console grid, `isConnected` lifecycle, `emotionData` 50-sample sliding window, Inworld `onMessage` packet handler, and Demo Simulator.
- `GraphPanel.jsx`: Recessed `#090e1a` polygraph bed with Recharts `<LineChart>`, `#colorStress` SVG gradient (`#22c55e` -> `#ef4444` > 70), `44px` stress numeral, and 4-column telemetry row.
- `TranscriptPanel.jsx`: Stenography-style timestamped log with hairline separators, single-line quick interrogation cues, and terminal input bar.
- `Controls.jsx`: Docked bottom hardware bar for connection state, `LIVE SDK` / `SIMULATOR` mode switch, `MIC`, `AUDIO`, and `RESET`.

## 5. Decision Log

- **2026-11-28**: Replaced floating `rounded-2xl` blurred SaaS cards, cyan/amber accents, and colored status pills with a borrowed-world forensic telemetry workstation (`#0f172a` / `#090e1a`, `1px` `#1e293b` hairlines, color strictly on glyphs and the polygraph stroke).

