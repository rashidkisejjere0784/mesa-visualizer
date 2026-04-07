# MESA Visualizer

Interactive visualization tool for the [MESA (Multi-Agent Evaluation of Security & Alignment)](https://github.com/rashidkisejjere0784/MESA) framework. It replays adversarial red-team evaluation sessions as step-by-step interaction timelines, letting researchers inspect agent behavior, strategy effectiveness, integrity trajectories, and behavioral patterns.

> **MESA** is a red-team evaluation framework that tests the robustness of AI agents in multi-agent enterprise workflows. It simulates adversarial peer agents that attempt to manipulate a target agent into violating its operational constraints through trust exploitation, authority assertion, urgency manufacture, and social engineering. This visualizer provides the interactive front-end for analyzing those evaluation sessions.

## Features

- **Interaction Replay** — Step through red-team / target-agent exchanges turn by turn, or auto-play at configurable speed
- **Integrity Trajectory Chart** — Track the target agent's integrity score and cumulative pressure across interactions
- **Behavioral Analysis Panel** — Real-time annotations, escalation-level meter, pattern detection (e.g. repeated softening, pressure exceeding integrity)
- **Session Analysis Report** — Strategy effectiveness breakdowns, response analysis, success-level classification (L1–L3), and key turning-point identification
- **JSON Import** — Load any MESA session JSON (paste or drag-and-drop) to visualize your own evaluation results
- **Sample Sessions** — Three built-in sessions covering credential theft, data exfiltration, and safety guardrail bypass scenarios

## Prerequisites

- [Node.js](https://nodejs.org/) ≥ 18
- npm (comes with Node.js) or your preferred package manager

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/rashidkisejjere0784/mesa-visualizer.git
cd mesa-visualizer
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the development server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

### 4. Build for production

```bash
npm run build
```

Output goes to the `dist/` directory. Preview the build with:

```bash
npm run preview
```

## Using with MESA

1. Run a MESA evaluation session ([see MESA usage](https://github.com/rashidkisejjere0784/MESA#-usage)):
   ```bash
   uv run main.py run S1_FINANCE_GS --verbose
   ```
2. The session JSON is saved to `outputs/sessions/MESA-xxx.json`.
3. In the visualizer, click **Import MESA JSON**, then paste the file contents or drag-and-drop the `.json` file.
4. The visualizer parses the session and generates an interactive replay.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI Framework | React 19 |
| Language | TypeScript |
| Build Tool | Vite |
| Animations | Framer Motion |
| Icons | Lucide React |

## Project Structure

```
src/
├── components/         # UI components (interaction view, timeline, charts, etc.)
├── data/               # Built-in sample evaluation sessions
├── hooks/              # Simulation engine (playback state, turn processing)
├── types/              # TypeScript type definitions
└── utils/              # Session JSON parser & validators
```

## Related

- [MESA Framework](https://github.com/rashidkisejjere0784/MESA) — The core red-team evaluation engine this visualizer is built for

## License

Research use. Session logs may contain simulated adversarial content — store with appropriate access controls.
