# AI Office

A desktop application for managing autonomous AI agents in a virtual office environment.

## Overview

AI Office provides a visual 3D workspace where AI agents work at desks, collaborate on tasks, and take breaks. As the "CEO," you can assign work, monitor agent activity, and approve tasks before they're executed.

## Features

- **3D Office View** — Visualized office scene with animated agents typing, walking to the coffee machine, and taking breaks
- **Dynamic Agent Count** — Adjust the number of active agents (1-8) via a slider control
- **CEO Desk** — Central control position for assigning tasks and monitoring agent progress
- **Task Board** — Kanban-style board with DAG-based dependency tracking and parallel scheduling
- **Approval Gate** — Review and approve agent tasks before execution
- **Audit Log** — Immutable log of all actions for transparency and compliance
- **Token Tracking** — Monitor cost per agent and per model
- **Break Room** — Agents can take breaks, grab coffee, or rest

## Technology Stack

- **Electron** — Desktop application framework
- **React 18** — User interface library
- **TypeScript** — Type-safe development
- **Vite** — Build tool and dev server
- **Three.js** — 3D graphics rendering
- **@react-three/fiber** — React renderer for Three.js
- **@react-three/drei** — Common Three.js helpers
- **better-sqlite3** — SQLite database library

## Getting Started

### Prerequisites

- Node.js (>= 18.x)
- npm or yarn

### Installation

```bash
git clone https://github.com/ananmay-cs/ai-office.git
cd ai-office
npm install
```

### Development

```bash
npm run dev
```

This starts the Electron development server with hot reloading.

### Building

```bash
npm run build
```

This packages the application into an Electron installer using electron-builder.

## Project Structure

```
src/
  main/          # Electron main process
  renderer/      # React renderer process
    components/  # UI components
    store/       # State management
    types/       # TypeScript interfaces
    services/    # API services
scripts/         # Build and verification scripts
```

## License

MIT