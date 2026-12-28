'use strict';

const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

// ---------------------------------------------------------------
// Paths & directories
// ---------------------------------------------------------------
const USER_DATA = app.getPath('userData');
const DB_PATH = path.join(USER_DATA, 'ai-office.db');
const OFFICES_DIR = path.join(USER_DATA, 'offices');
fs.mkdirSync(OFFICES_DIR, { recursive: true });

// ---------------------------------------------------------------
// SQLite schema (immutable audit log + all state)
// ---------------------------------------------------------------
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS offices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,
  office_id TEXT NOT NULL,
  seat_id TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  model TEXT NOT NULL,
  specialty TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'idle',
  provider TEXT NOT NULL DEFAULT 'local',
  avatar TEXT NOT NULL DEFAULT '🤖',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (office_id) REFERENCES offices(id)
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  office_id TEXT NOT NULL,
  name TEXT NOT NULL,
  folder_path TEXT NOT NULL,
  objective TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned',
  ceo_approved INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (office_id) REFERENCES offices(id)
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  agent_id TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned',
  priority INTEGER NOT NULL DEFAULT 0,
  depends_on TEXT NOT NULL DEFAULT '[]',
  branch TEXT,
  worktree TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER,
  FOREIGN KEY (project_id) REFERENCES projects(id),
  FOREIGN KEY (agent_id) REFERENCES agents(id)
);

CREATE TABLE IF NOT EXISTS approvals (
  id TEXT PRIMARY KEY,
  office_id TEXT NOT NULL,
  project_id TEXT,
  requesting_agent TEXT NOT NULL,
  request_type TEXT NOT NULL,
  description TEXT NOT NULL,
  reason TEXT NOT NULL,
  expected_outcome TEXT NOT NULL,
  estimated_cost TEXT NOT NULL DEFAULT '0',
  status TEXT NOT NULL DEFAULT 'pending',
  decided_by TEXT,
  decided_at INTEGER,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (office_id) REFERENCES offices(id)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  office_id TEXT NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '{}',
  timestamp INTEGER NOT NULL,
  FOREIGN KEY (office_id) REFERENCES offices(id)
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  office_id TEXT NOT NULL,
  from_agent TEXT NOT NULL,
  to_agent TEXT NOT NULL,
  thread_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  payload TEXT NOT NULL DEFAULT '{}',
  read INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (office_id) REFERENCES offices(id)
);

CREATE TABLE IF NOT EXISTS tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  office_id TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  model TEXT NOT NULL,
  tokens_in INTEGER NOT NULL DEFAULT 0,
  tokens_out INTEGER NOT NULL DEFAULT 0,
  cost_usd REAL NOT NULL DEFAULT 0,
  recorded_at INTEGER NOT NULL,
  FOREIGN KEY (office_id) REFERENCES offices(id)
);
`);

const now = () => Date.now();

// ---------------------------------------------------------------
// Audit helper
// ---------------------------------------------------------------
function audit(officeId, actor, action, targetType, targetId, details = {}) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  db.prepare(
    `INSERT INTO audit_log (id, office_id, actor, action, target_type, target_id, details, timestamp)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, officeId, actor, action, targetType, targetId, JSON.stringify(details), now());
  return id;
}

// ---------------------------------------------------------------
// Window management
// ---------------------------------------------------------------
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, '../../assets/icon.png'),
    title: 'AI Office',
    show: false,
  });

  // In dev, load from Vite dev server; in prod, load from dist
  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ---------------------------------------------------------------
// IPC Handlers — Offices
// ---------------------------------------------------------------
ipcMain.handle('office:list', () => {
  return db.prepare('SELECT * FROM offices ORDER BY created_at DESC').all();
});

ipcMain.handle('office:create', (_, { name }) => {
  const id = `office-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const t = now();
  db.prepare(
    'INSERT INTO offices (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)'
  ).run(id, name, t, t);
  audit(id, 'system', 'office_created', 'office', id, { name });
  return { id, name, created_at: t };
});

ipcMain.handle('office:get', (_, { id }) => {
  return db.prepare('SELECT * FROM offices WHERE id = ?').get(id);
});

// ---------------------------------------------------------------
// IPC Handlers — Agents (AI employees)
// ---------------------------------------------------------------
ipcMain.handle('agent:list', (_, { officeId }) => {
  return db.prepare('SELECT * FROM agents WHERE office_id = ? ORDER BY seat_id').all(officeId);
});

ipcMain.handle('agent:create', (_, { officeId, seatId, name, role, model, specialty, provider, avatar }) => {
  const id = `agent-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const t = now();
  db.prepare(
    `INSERT INTO agents (id, office_id, seat_id, name, role, model, specialty, status, provider, avatar, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, officeId, seatId, name, role, model, specialty, 'idle', provider, avatar, t, t);
  audit(officeId, 'system', 'agent_created', 'agent', id, { seatId, role, model });
  return { id, ...{ seatId, name, role, model, specialty, status: 'idle', provider, avatar }, created_at: t };
});

ipcMain.handle('agent:update', (_, { id, updates }) => {
  const fields = Object.keys(updates);
  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = [...fields.map(f => updates[f]), id];
  db.prepare(`UPDATE agents SET ${setClause}, updated_at = ? WHERE id = ?`).run(...values, now(), id);
  const agent = db.prepare('SELECT * FROM agents WHERE id = ?').get(id);
  audit(agent.office_id, 'system', 'agent_updated', 'agent', id, updates);
  return agent;
});

ipcMain.handle('agent:delete', (_, { id }) => {
  const agent = db.prepare('SELECT * FROM agents WHERE id = ?').get(id);
  if (agent) {
    db.prepare('DELETE FROM agents WHERE id = ?').run(id);
    audit(agent.office_id, 'system', 'agent_deleted', 'agent', id, { seatId: agent.seatId });
  }
  return { ok: true };
});

// ---------------------------------------------------------------
// IPC Handlers — Projects
// ---------------------------------------------------------------
ipcMain.handle('project:list', (_, { officeId }) => {
  return db.prepare('SELECT * FROM projects WHERE office_id = ? ORDER BY created_at DESC').all(officeId);
});

ipcMain.handle('project:create', (_, { officeId, name, folderPath, objective }) => {
  const id = `project-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const t = now();
  db.prepare(
    `INSERT INTO projects (id, office_id, name, folder_path, objective, status, ceo_approved, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'planned', 0, ?, ?)`
  ).run(id, officeId, name, folderPath, objective, t, t);
  audit(officeId, 'CEO', 'project_created', 'project', id, { name, objective });
  return { id, name, folderPath, objective, status: 'planned', ceoApproved: false };
});

ipcMain.handle('project:approve', (_, { projectId }) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
  if (!project) throw new Error('Project not found');
  db.prepare(
    'UPDATE projects SET status = ?, ceo_approved = 1, updated_at = ? WHERE id = ?'
  ).run('approved', now(), projectId);
  audit(project.office_id, 'CEO', 'project_approved', 'project', projectId, { name: project.name });
  return { ok: true, projectId, approved: true };
});

ipcMain.handle('project:reject', (_, { projectId }) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
  if (!project) throw new Error('Project not found');
  db.prepare(
    'UPDATE projects SET status = ?, updated_at = ? WHERE id = ?'
  ).run('rejected', now(), projectId);
  audit(project.office_id, 'CEO', 'project_rejected', 'project', projectId, { name: project.name });
  return { ok: true, projectId, approved: false };
});

// ---------------------------------------------------------------
// IPC Handlers — Tasks (DAG)
// ---------------------------------------------------------------
ipcMain.handle('task:list', (_, { projectId }) => {
  return db.prepare('SELECT * FROM tasks WHERE project_id = ? ORDER BY created_at ASC').all(projectId);
});

ipcMain.handle('task:create', (_, { projectId, agentId, title, description, priority, dependsOn }) => {
  const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const t = now();
  db.prepare(
    `INSERT INTO tasks (id, project_id, agent_id, title, description, status, priority, depends_on, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'planned', ?, ?, ?, ?)`
  ).run(id, projectId, agentId || null, title, description, priority || 0, JSON.stringify(dependsOn || []), t, t);
  return { id, projectId, agentId, title, description, status: 'planned', priority: priority || 0, dependsOn: dependsOn || [] };
});

ipcMain.handle('task:update', (_, { id, updates }) => {
  const fields = Object.keys(updates);
  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = [...fields.map(f => updates[f]), id];
  db.prepare(`UPDATE tasks SET ${setClause}, updated_at = ? WHERE id = ?`).run(...values, now(), id);
  if (updates.status === 'completed') {
    db.prepare('UPDATE tasks SET completed_at = ? WHERE id = ?').run(now(), id);
  }
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  return task;
});

// DAG: return tasks ready to run (all deps completed)
ipcMain.handle('dag:ready', (_, { projectId }) => {
  const tasks = db.prepare('SELECT * FROM tasks WHERE project_id = ? ORDER BY priority DESC, created_at ASC').all(projectId);
  const completed = new Set(tasks.filter(t => t.status === 'completed').map(t => t.id));
  const running = new Set(tasks.filter(t => t.status === 'running').map(t => t.id));
  const ready = [];
  for (const t of tasks) {
    if (t.status !== 'planned') continue;
    const deps = JSON.parse(t.depends_on || '[]');
    if (deps.length === 0) {
      ready.push(t);
      continue;
    }
    const allDone = deps.every(d => completed.has(d));
    if (allDone && !running.has(t.id)) ready.push(t);
  }
  return ready;
});

// DAG: full graph for visualization
ipcMain.handle('dag:graph', (_, { projectId }) => {
  const tasks = db.prepare('SELECT * FROM tasks WHERE project_id = ? ORDER BY created_at ASC').all(projectId);
  const nodes = tasks.map(t => ({
    id: t.id,
    label: t.title,
    status: t.status,
    agentId: t.agent_id,
    dependsOn: JSON.parse(t.depends_on || '[]'),
  }));
  const edges = [];
  for (const t of tasks) {
    for (const d of JSON.parse(t.depends_on || '[]')) {
      edges.push({ from: d, to: t.id });
    }
  }
  return { nodes, edges };
});

// ---------------------------------------------------------------
// IPC Handlers — Approvals (CEO gate)
// ---------------------------------------------------------------
ipcMain.handle('approval:list', (_, { officeId }) => {
  return db.prepare('SELECT * FROM approvals WHERE office_id = ? ORDER BY created_at DESC').all(officeId);
});

ipcMain.handle('approval:create', (_, { officeId, projectId, requestingAgent, requestType, description, reason, expectedOutcome, estimatedCost }) => {
  const id = `approval-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const t = now();
  db.prepare(
    `INSERT INTO approvals (id, office_id, project_id, requesting_agent, request_type, description, reason, expected_outcome, estimated_cost, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
  ).run(id, officeId, projectId || null, requestingAgent, requestType, description, reason, expectedOutcome, estimatedCost || '0', t);
  audit(officeId, requestingAgent, 'approval_requested', 'approval', id, { requestType });
  return { id, status: 'pending' };
});

ipcMain.handle('approval:decide', (_, { approvalId, decision, decidedBy }) => {
  const approval = db.prepare('SELECT * FROM approvals WHERE id = ?').get(approvalId);
  if (!approval) throw new Error('Approval not found');
  const status = decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'modification_requested';
  db.prepare(
    'UPDATE approvals SET status = ?, decided_by = ?, decided_at = ? WHERE id = ?'
  ).run(status, decidedBy, now(), approvalId);
  audit(approval.office_id, decidedBy, `approval_${decision}d`, 'approval', approvalId, { requestType: approval.request_type });
  return { ok: true, status };
});

// ---------------------------------------------------------------
// IPC Handlers — Messages (inter-agent comms)
// ---------------------------------------------------------------
ipcMain.handle('message:list', (_, { officeId, threadId }) => {
  if (threadId) {
    return db.prepare('SELECT * FROM messages WHERE office_id = ? AND thread_id = ? ORDER BY created_at ASC').all(officeId, threadId);
  }
  return db.prepare('SELECT * FROM messages WHERE office_id = ? ORDER BY created_at DESC').all(officeId);
});

ipcMain.handle('message:send', (_, { officeId, fromAgent, toAgent, threadId, subject, payload }) => {
  const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const t = now();
  db.prepare(
    `INSERT INTO messages (id, office_id, from_agent, to_agent, thread_id, subject, payload, read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`
  ).run(id, officeId, fromAgent, toAgent, threadId, subject, JSON.stringify(payload || {}), t);
  // Notify renderer via main window
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('message:received', { id, officeId, fromAgent, toAgent, threadId, subject, payload, createdAt: t });
  }
  return { id, createdAt: t };
});

// ---------------------------------------------------------------
// IPC Handlers — Tokens / cost tracking
// ---------------------------------------------------------------
ipcMain.handle('tokens:record', (_, { officeId, agentId, model, tokensIn, tokensOut, costUsd }) => {
  db.prepare(
    `INSERT INTO tokens (office_id, agent_id, model, tokens_in, tokens_out, cost_usd, recorded_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(officeId, agentId, model, tokensIn, tokensOut, costUsd, now());
  return { ok: true };
});

ipcMain.handle('tokens:summary', (_, { officeId }) => {
  const rows = db.prepare(
    `SELECT agent_id, model, SUM(tokens_in) as tokens_in, SUM(tokens_out) as tokens_out, SUM(cost_usd) as cost_usd
     FROM tokens WHERE office_id = ? GROUP BY agent_id, model`
  ).all(officeId);
  return rows;
});

// ---------------------------------------------------------------
// IPC Handlers — Audit log
// ---------------------------------------------------------------
ipcMain.handle('audit:list', (_, { officeId, limit = 100 }) => {
  return db.prepare(
    'SELECT * FROM audit_log WHERE office_id = ? ORDER BY timestamp DESC LIMIT ?'
  ).all(officeId, limit);
});

// ---------------------------------------------------------------
// IPC Handlers — Git worktree (read-only operations, no secrets)
// ---------------------------------------------------------------
const { execSync, execFileSync } = require('child_process');

function gitCmd(cwd, args) {
  try {
    return execSync('git', args, { cwd, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (e) {
    return e.stderr ? e.stderr.toString() : e.message;
  }
}

ipcMain.handle('git:status', (_, { folderPath }) => {
  return { output: gitCmd(folderPath, ['status', '--porcelain']), ok: true };
});

ipcMain.handle('git:branch', (_, { folderPath }) => {
  return { output: gitCmd(folderPath, ['branch', '--show-current']), ok: true };
});

ipcMain.handle('git:log', (_, { folderPath, limit = 10 }) => {
  return { output: gitCmd(folderPath, ['log', `--max-count=${limit}`, '--oneline']), ok: true };
});

ipcMain.handle('git:worktree:add', (_, { repoPath, worktreePath, branch }) => {
  try {
    execSync('git', ['worktree', 'add', '-b', branch, worktreePath], { cwd: repoPath, encoding: 'utf8', stdio: 'pipe' });
    return { ok: true, worktreePath, branch };
  } catch (e) {
    return { ok: false, error: e.stderr ? e.stderr.toString() : e.message };
  }
});

// ---------------------------------------------------------------
// Expose DB path for diagnostics
// ---------------------------------------------------------------
ipcMain.handle('app:info', () => ({
  dbPath: DB_PATH,
  officesDir: OFFICES_DIR,
  version: app.getVersion(),
}));
