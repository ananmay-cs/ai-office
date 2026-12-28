# AI Office

![Banner](https://raw.githubusercontent.com/ananmay-cs/ai-office/master/src/renderer/assets/banner.png)

A desktop application for managing autonomous AI agents in a virtual office environment.

## 🏢 Overview

AI Office provides a visual 3D workspace where AI agents work at desks, collaborate on tasks, and take breaks. As the "CEO," you can assign work, monitor agent activity, and approve tasks before they're executed.

![3D Office Screenshot](https://img.shields.io/badge/3D%20Office-Visual%20Workspace-blue?style=for-the-badge)

## ✨ Features

- **3D Office View** — Visualized office scene with animated agents typing, walking to the coffee machine, and taking breaks
- **Dynamic Agent Count** — Adjust the number of active agents (1-8) via a slider control
- **CEO Desk** — Central control position for assigning tasks and monitoring agent progress
- **Task Board** — Kanban-style board with DAG-based dependency tracking and parallel scheduling
- **Approval Gate** — Review and approve agent tasks before execution
- **Audit Log** — Immutable log of all actions for transparency and compliance
- **Token Tracking** — Monitor cost per agent and per model
- **Break Room** — Agents can take breaks, grab coffee, or rest

![Features Badge](https://img.shields.io/badge/Features-8%20Major%20Features-critical?style=for-the-badge)

## 📊 Architecture

```mermaid
graph TD
    subgraph Electron Main Process
        A[Main Process] -->|IPC| B[SQLite DB]
        A -->|IPC| C[Window Management]
    end
    subgraph Renderer React
        D[React 18] -->|Three.js| E[3D Office Scene]
        D -->|State| F[Store]
        F -->|Actions| G[Agent Workers]
    end
    style Electron Main fill:#f9f9f9,stroke:#333,stroke-width:1px
    style Renderer React fill:#e8f5e9,stroke:#333,stroke-width:1px
```

## 🛠 Technology Stack

![Electron](https://img.shields.io/badge/Electron-333333?style=for-the-badge&logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=three.js&logoColor=white)
![React Three Fiber](https://img.shields.io/badge/@react-three/fiber-20232A?style=for-the-badge)
![Better SQLite](https://img.shields.io/badge/better--sqlite3-005555?style=for-the-badge)

## 🚀 Getting Started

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

## 📁 Project Structure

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

## 📄 License

MIT

---

**Built with ❤️ for autonomous AI agent workflow management**

![Last Updated](https://img.shields.io/github/last-update/ananmay-cs/ai-office?style=for-the-badge)
![Repo Size](https://img.shields.io/github/repo-size/ananmay-cs/ai-office?style=for-the-badge)
![License](https://img.shields.io/github/license/ananmay-cs/ai-office?style=for-the-badge)