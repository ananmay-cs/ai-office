import type {
  Agent, Project, Task, Approval, Message, AuditEntry, TokenRecord,
  DAGGraph, OfficeInfo, CreateAgentInput, CreateProjectInput, CreateTaskInput,
  CreateMessageInput, CreateApprovalInput, ApprovalStatus, ProjectStatus, TokenSummary,
} from '@/types';
import { api } from '@/services/api';

// ---------------------------------------------------------------
// Evented state store
// ---------------------------------------------------------------
type Listener = (state: OfficeState) => void;

export class OfficeState {
  officeId: string | null = null;
  offices: OfficeInfo[] = [];
  agents: Agent[] = [];
  projects: Project[] = [];
  tasks: Task[] = [];
  approvals: Approval[] = [];
  messages: Message[] = [];
  audit: AuditEntry[] = [];
  tokens: TokenSummary[] = [];
  dag: DAGGraph = { nodes: [], edges: [] };
  officeInfo: OfficeInfo | null = null;
  loading = false;
  error: string | null = null;

  private listeners: Listener[] = [];

  subscribe(fn: Listener) {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter(l => l !== fn); };
  }

  private emit() {
    for (const fn of this.listeners) fn(this);
  }

  private setLoading(v: boolean) { this.loading = v; this.emit(); }
  private setError(e: string | null) { this.error = e; this.emit(); }

  // ---------- Offices ----------
  async loadOffices() {
    this.setLoading(true);
    try {
      const list = await api.listOffices();
      this.offices = list;
      this.officeInfo = list[0] || null;
      if (this.officeId === null && list[0]) this.officeId = list[0].id;
      this.emit();
    } catch (e) { this.setError(String(e)); }
    finally { this.setLoading(false); }
  }

  async createOffice(name: string) {
    const info = await api.createOffice(name);
    this.officeId = info.id;
    this.officeInfo = info;
    this.emit();
    return info;
  }

  async getOffice(id: string) {
    this.officeInfo = await api.getOffice(id);
    this.emit();
  }

  async switchOffice(id: string) {
    this.officeId = id;
    this.officeInfo = this.offices.find(o => o.id === id) || null;
    await this.loadAll();
  }

  // ---------- Agents ----------
  async loadAgents() {
    if (!this.officeId) return;
    this.agents = await api.listAgents(this.officeId);
    this.emit();
  }

  async createAgent(input: CreateAgentInput) {
    if (!this.officeId) throw new Error('No office selected');
    const agent = await api.createAgent(this.officeId, input);
    this.agents.push(agent);
    this.emit();
    return agent;
  }

  async updateAgent(id: string, updates: Partial<Agent>) {
    const agent = await api.updateAgent(id, updates);
    this.agents = this.agents.map(a => a.id === id ? agent : a);
    this.emit();
    return agent;
  }

  async deleteAgent(id: string) {
    await api.deleteAgent(id);
    this.agents = this.agents.filter(a => a.id !== id);
    this.emit();
  }

  // ---------- Projects ----------
  async loadProjects() {
    if (!this.officeId) return;
    this.projects = await api.listProjects(this.officeId);
    this.emit();
  }

  async createProject(input: CreateProjectInput) {
    if (!this.officeId) throw new Error('No office selected');
    const project = await api.createProject(this.officeId, input);
    this.projects.push(project);
    this.emit();
    return project;
  }

  async approveProject(projectId: string) {
    const res = await api.approveProject(projectId);
    this.projects = this.projects.map(p => p.id === projectId ? { ...p, status: 'approved', ceoApproved: true } : p);
    this.emit();
    return res;
  }

  async rejectProject(projectId: string) {
    const res = await api.rejectProject(projectId);
    this.projects = this.projects.map(p => p.id === projectId ? { ...p, status: 'rejected' as ProjectStatus, ceoApproved: false } : p);
    this.emit();
    return res;
  }

  // ---------- Tasks ----------
  async loadTasks(projectId: string) {
    this.tasks = await api.listTasks(projectId);
    this.emit();
  }

  async createTask(input: CreateTaskInput) {
    const task = await api.createTask(input);
    this.tasks.push(task);
    this.emit();
    return task;
  }

  async updateTask(id: string, updates: Partial<Task>) {
    const task = await api.updateTask(id, updates);
    this.tasks = this.tasks.map(t => t.id === id ? task : t);
    this.emit();
    return task;
  }

  async loadDAG(projectId: string) {
    const [ready, graph] = await Promise.all([api.dagReady(projectId), api.dagGraph(projectId)]);
    this.dag = graph;
    this.emit();
    return ready;
  }

  // ---------- Approvals ----------
  async loadApprovals() {
    if (!this.officeId) return;
    this.approvals = await api.listApprovals(this.officeId);
    this.emit();
  }

  async createApproval(input: CreateApprovalInput) {
    if (!this.officeId) throw new Error('No office selected');
    const approval = await api.createApproval(this.officeId, input);
    this.approvals.unshift(approval);
    this.emit();
    return approval;
  }

  async decideApproval(approvalId: string, decision: 'approve' | 'reject' | 'modification_requested', decidedBy: string) {
    const res = await api.decideApproval(approvalId, decision, decidedBy);
    this.approvals = this.approvals.map(a => a.id === approvalId ? { ...a, status: decision as ApprovalStatus, decidedBy, decidedAt: Date.now() } : a);
    this.emit();
    return res;
  }

  // ---------- Messages ----------
  async loadMessages(threadId?: string) {
    if (!this.officeId) return;
    this.messages = await api.listMessages(this.officeId, threadId);
    this.emit();
  }

  async sendMessage(input: CreateMessageInput) {
    const res = await api.sendMessage(input);
    await this.loadMessages(input.threadId);
    return res;
  }

  // ---------- Tokens ----------
  async loadTokens() {
    if (!this.officeId) return;
    this.tokens = await api.tokenSummary(this.officeId);
    this.emit();
  }

  async recordTokens(agentId: string, model: string, tokensIn: number, tokensOut: number, costUsd: number) {
    if (!this.officeId) return;
    await api.recordTokens(this.officeId, agentId, model, tokensIn, tokensOut, costUsd);
    await this.loadTokens();
  }

  // ---------- Audit ----------
  async loadAudit() {
    if (!this.officeId) return;
    this.audit = await api.listAudit(this.officeId);
    this.emit();
  }

  async loadAll() {
    await this.loadOffices();
    if (this.officeId) {
      await Promise.all([
        this.loadAgents(),
        this.loadProjects(),
        this.loadApprovals(),
        this.loadAudit(),
        this.loadTokens(),
      ]);
    }
  }

  // ---------- Git ----------
  async gitStatus(folderPath: string) { return api.gitStatus(folderPath); }
  async gitBranch(folderPath: string) { return api.gitBranch(folderPath); }
  async gitLog(folderPath: string, limit = 10) { return api.gitLog(folderPath, limit); }
  async gitWorktreeAdd(repoPath: string, worktreePath: string, branch: string) {
    return api.gitWorktreeAdd(repoPath, worktreePath, branch);
  }

  async loadAppInfo() {
    const info = await api.appInfo();
    this.emit();
    return info;
  }
}

// ---------------------------------------------------------------
// React hook
// ---------------------------------------------------------------
import { useState, useEffect, useCallback } from 'react';

type BoundActions = {
  [K in keyof OfficeState as OfficeState[K] extends (...args: any[]) => any ? K : never]: OfficeState[K];
};

export function useOfficeStore() {
  const [state] = useState(new OfficeState());
  const [, forceRender] = useState(0);

  useEffect(() => {
    const unsub = state.subscribe(() => forceRender(n => n + 1));
    state.loadAll();
    return unsub;
  }, []);

  const bound = new Proxy<BoundActions>({} as BoundActions, {
    get(_, prop) {
      const fn = (state as any)[prop as keyof OfficeState];
      if (typeof fn === 'function') return (...args: any[]) => {
        const r = fn.apply(state, args);
        forceRender(n => n + 1);
        return r;
      };
      return fn;
    },
    ownKeys() {
      return Object.keys(state).filter(k => typeof (state as any)[k] === 'function') as Array<keyof OfficeState>;
    },
    getOwnPropertyDescriptor() {
      return { enumerable: true, configurable: true };
    },
  });

  return { state, ...bound };
}

export const store = new OfficeState();
