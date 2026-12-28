# AI Office

A desktop app where a team of AI agents sit at desks, pick up tasks, and get work done while you watch from the CEO chair.

## What it does

- **Multi-agent workspace** — assign agents to workstations, each with a model, specialty, and role
- **3D office view** — animated agents typing, walking to the coffee machine, taking breaks
- **CEO approval gate** — nothing ships without your sign-off
- **Task board** — kanban with dependency tracking (DAG) and parallel scheduling
- **Break room** — water-cooler chatter and a vending machine (because why not)
- **Audit log** — every action recorded, immutable
- **Token tracking** — cost per agent, per model

## Stack

Electron · React 18 · TypeScript · Vite · Three.js · better-sqlite3

## Run locally

```bash
git clone https://github.com/ananmay-cs/ai-office.git
cd ai-office
npm install
npm run dev
```

## Build

```bash
npm run build
```

Outputs a packaged Electron app via electron-builder.

## License

MIT
