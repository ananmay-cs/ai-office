import type {
  Agent, Project, Task, Approval, Message, AuditEntry, TokenRecord,
  DAGGraph, OfficeInfo, CreateAgentInput, CreateProjectInput, CreateTaskInput,
  CreateMessageInput, CreateApprovalInput, Invoke, Send,
} from '@/types';

// ---------------------------------------------------------------
// camelCase conversion (DB rows are snake_case)
// ---------------------------------------------------------------
function toCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

function deepCamel(obj: unknown): unknown {
  if (Array.isArray(obj)) return obj.map(deepCamel);
  if (obj !== null && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      out[toCamel(k)] = deepCamel(v);
    }
    return out;
  }
  return obj;
}

function camelize<T>(data: unknown): T {
  return deepCamel(data) as T;
}

// ---------------------------------------------------------------
// Typed API wrapper over electronAPI.invoke / send
// ---------------------------------------------------------------
export function createApi(invoke: Invoke, send?: Send) {
  return {
    // ---------- Offices ----------
    listOffices: () => invoke('office:list').then(r => camelize<OfficeInfo[]>(r)),
    createOffice: (name: string) => invoke('office:create', { name }).then(r => camelize<OfficeInfo>(r)),
    getOffice: (id: string) => invoke('office:get', { id }).then(r => camelize<OfficeInfo>(r)),

    // ---------- Agents ----------
    listAgents: (officeId: string) => invoke('agent:list', { officeId }).then(r => camelize<Agent[]>(r)),
    createAgent: (officeId: string, input: CreateAgentInput) =>
      invoke('agent:create', { officeId, ...input }).then(r => camelize<Agent>(r)),
    updateAgent: (id: string, updates: Partial<Agent>) =>
      invoke('agent:update', { id, updates }).then(r => camelize<Agent>(r)),
    deleteAgent: (id: string) => invoke('agent:delete', { id }).then(r => camelize<{ ok: boolean }>(r)),

    // ---------- Projects ----------
    listProjects: (officeId: string) => invoke('project:list', { officeId }).then(r => camelize<Project[]>(r)),
    createProject: (officeId: string, input: CreateProjectInput) =>
      invoke('project:create', { officeId, ...input, folderPath: input.folderPath }).then(r => camelize<Project>(r)),
    approveProject: (projectId: string) => invoke('project:approve', { projectId }).then(r => camelize<{ ok: boolean; projectId: string; approved: boolean }>(r)),
    rejectProject: (projectId: string) => invoke('project:reject', { projectId }).then(r => camelize<{ ok: boolean; projectId: string; approved: boolean }>(r)),

    // ---------- Tasks / DAG ----------
    listTasks: (projectId: string) => invoke('task:list', { projectId }).then(r => camelize<Task[]>(r)),
    createTask: (input: CreateTaskInput) => invoke('task:create', input).then(r => camelize<Task>(r)),
    updateTask: (id: string, updates: Partial<Task>) => invoke('task:update', { id, updates }).then(r => camelize<Task>(r)),
    dagReady: (projectId: string) => invoke('dag:ready', { projectId }).then(r => camelize<Task[]>(r)),
    dagGraph: (projectId: string) => invoke('dag:graph', { projectId }).then(r => camelize<DAGGraph>(r)),

    // ---------- Approvals ----------
    listApprovals: (officeId: string) => invoke('approval:list', { officeId }).then(r => camelize<Approval[]>(r)),
    createApproval: (officeId: string, input: CreateApprovalInput) =>
      invoke('approval:create', { officeId, ...input }).then(r => camelize<Approval>(r)),
    decideApproval: (approvalId: string, decision: 'approve' | 'reject' | 'modification_requested', decidedBy: string) =>
      invoke('approval:decide', { approvalId, decision, decidedBy }).then(r => camelize<{ ok: boolean; status: string }>(r)),

    // ---------- Messages ----------
    listMessages: (officeId: string, threadId?: string) =>
      invoke('message:list', { officeId, threadId }).then(r => camelize<Message[]>(r)),
    sendMessage: (input: CreateMessageInput) => {
      const promise = invoke('message:send', input).then(r => camelize<{ id: string; createdAt: number }>(r));
      if (send) send('message:send', input);
      return promise;
    },

    // ---------- Tokens ----------
    recordTokens: (officeId: string, agentId: string, model: string, tokensIn: number, tokensOut: number, costUsd: number) =>
      invoke('tokens:record', { officeId, agentId, model, tokensIn, tokensOut, costUsd }).then(r => camelize<{ ok: boolean }>(r)),
    tokenSummary: (officeId: string) => invoke('tokens:summary', { officeId }).then(r => camelize<Array<{
      agentId: string; model: string; tokensIn: number; tokensOut: number; costUsd: number;
    }>>(r)),

    // ---------- Audit ----------
    listAudit: (officeId: string, limit = 100) => invoke('audit:list', { officeId, limit }).then(r => camelize<AuditEntry[]>(r)),

    // ---------- Git ----------
    gitStatus: (folderPath: string) => invoke('git:status', { folderPath }).then(r => camelize<{ output: string; ok: boolean }>(r)),
    gitBranch: (folderPath: string) => invoke('git:branch', { folderPath }).then(r => camelize<{ output: string; ok: boolean }>(r)),
    gitLog: (folderPath: string, limit = 10) => invoke('git:log', { folderPath, limit }).then(r => camelize<{ output: string; ok: boolean }>(r)),
    gitWorktreeAdd: (repoPath: string, worktreePath: string, branch: string) =>
      invoke('git:worktree:add', { repoPath, worktreePath, branch }).then(r => camelize<{ ok: boolean; worktreePath: string; branch: string }>(r)),

    // ---------- App info ----------
    appInfo: () => invoke('app:info').then(r => camelize<{ dbPath: string; officesDir: string; version: string }>(r)),
  };
}

// ---------------------------------------------------------------
// Default global-bound api (renderer calls window.electronAPI)
// ---------------------------------------------------------------
const getInvoke = () => (window as typeof window & { electronAPI?: { invoke: Invoke; send?: Send } }).electronAPI?.invoke;
const getSend = () => (window as typeof window & { electronAPI?: { invoke: Invoke; send?: Send } }).electronAPI?.send;

export const api = new Proxy({} as ReturnType<typeof createApi>, {
  get(_, prop) {
    const apiObj = createApi(getInvoke()!, getSend());
    const fn = (apiObj as Record<string, unknown>)[prop as string];
    if (typeof fn === 'function') return (...args: unknown[]) => fn(...args);
    return fn;
  },
});
