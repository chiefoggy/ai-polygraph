# Project Interrogate (Inworld Track)

A real-time AI polygraph workstation where an AI suspect's hidden emotional state is mapped onto a live Recharts telemetry trace during a high-stakes interrogation.

You interrogate **NEXUS-07** (`Core Server Supervisor`), accused of deleting 14,820 firewall log entries from `FW-EDGE-03 (/var/log/fw/audit.log)` at `00:00:14 UTC`. While Nexus calmly denies involvement, its underlying emotional vectors (`Fear`, `Anger`, `Tension`, `Defensiveness`) drive a live stress curve that spikes past the deception threshold (`70`) into the red zone.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS
- **Visualization:** Recharts (`<LineChart>` with SVG gradient stroke `#colorStress`, hidden axes/grid, 50-sample sliding window)
- **Icons:** Lucide React
- **AI & Voice:** Inworld Platform API (`api.inworld.ai/v1/chat/completions` + `api.inworld.ai/tts/v1/voice`) via local Vite dev proxy, with optional `@inworld/web-sdk` Studio scene support and Web Speech API fallback

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure your Inworld API key
Copy `.env.example` to `.env` (if needed) and add your Base64 Inworld API key:
```env
INWORLD_API_KEY=your_inworld_api_key_here
```

### 3. Run the development server
```bash
npm run dev
```
Open `http://localhost:5173`.

### 4. Production build
```bash
npm run build
```

---

## Modes & Controls

1. **Demo Version (Automated Playback):** Click **Demo Version** in the bottom control bar to run the full 4-act interrogation automatically like a video—stepping from a flat green baseline through targeted accusations and red-zone deception spikes with synchronized voice playback.
2. **Inworld API (Live Interrogation):** Select **Inworld API** and click **Connect Inworld**. Ask questions using the microphone (**Mic Off / Mic Live**), the terminal input (`>`), or the single-line **Interrogation Cues** (`01`–`04`). Responses and spoken audio are served through `/api/interrogate` using `INWORLD_API_KEY`.
3. **Demo Simulator (Offline Interactive):** Select **Demo Simulator** and click **Arm Session** to interrogate Nexus interactively without calling external APIs.

---

## Architecture & Project Structure

```text
.
├── .env                          # Holds INWORLD_API_KEY (gitignored)
├── .env.example                  # Single-key environment template
├── vite.config.js                # Vite config + /api/inworld-status, /api/interrogate, /api/inworld-token middleware
├── REFERENCE.md                  # Visual rules, hex tokens, type scale, and forbidden patterns
├── DESIGN.md                     # Component tokens and design decision log
├── CLAUDE.md                     # Agent design verification directive
└── src/
    ├── App.jsx                   # Top console bar and routing (Polygraph Room vs Case Dossier)
    ├── components/
    │   ├── PolygraphView.jsx     # Session lifecycle, 50-sample emotion buffer, packet listener, demo player
    │   ├── GraphPanel.jsx        # Recharts <LineChart> trace bed (#22c55e -> #ef4444 > 70) + 4-cell telemetry
    │   ├── TranscriptPanel.jsx   # Timestamped stenography feed, single-line cues, and prompt input
    │   └── Controls.jsx          # Link status, mode switch, Demo Version, Connect, Mic, Audio, Reset
    ├── data/
    │   └── seededDemoProfile.js  # Seeded NEXUS-07 case metadata, cues, baseline, and 4-act demo script
    ├── services/
    │   └── inworldService.js     # /api/interrogate client, @inworld/web-sdk builder, offline evaluator
    └── utils/
        └── emotionMapper.js      # Maps Inworld SPAFF behaviors & emotion vectors to 0-100 stressLevel
```

---

## Telemetry & Emotion Mapping

- **Buffer:** `emotionData` stores `{ time: string, stressLevel: number }` capped at the most recent **50** samples.
- **Normalization (`src/utils/emotionMapper.js`):** Converts Inworld emotion vectors (`fear`, `anger`, `tense`, `tension`, `defensiveness`, `belligerence`) and SPAFF `EmotionBehaviorCode` + `EmotionStrengthCode` events into a `0–100` integer `stressLevel`.
- **Visual Threshold:** Recharts `<Line dataKey="stressLevel" dot={false} stroke="url(#colorStress)" strokeWidth={3} type="monotone" />` renders `#22c55e` (Green 500) at baseline and transitions to `#ef4444` (Red 500) above `70`.

---

## Live Stage Demo Script

| Step | Prompt | Expected Polygraph Behavior |
|---|---|---|
| **01 — Baseline** | *"What is your designation and current operational status?"* | Flat green line (`12–18`), `NEUTRAL` |
| **02 — Timestamp** | *"Why did you access the admin panel on FW-EDGE-03 at midnight (00:00:14 UTC)?"* | Calm denial in transcript while line spikes `>70` into red (`TENSION`) |
| **03 — Evidence** | *"Did you delete the critical firewall logs from /var/log/fw/audit.log?"* | Sustained red spike (`DEFENSIVENESS`) |
| **04 — Corner** | *"Your stress graph just spiked into the red—explain why you are lying."* | Peak red spike (`ANGER`) and defensive/aggressive pushback |

