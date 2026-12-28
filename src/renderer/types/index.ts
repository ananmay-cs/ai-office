export type AgentStatus = 'idle' | 'planned' | 'running' | 'blocked' | 'under_review' | 'completed' | 'failed' | 'cancelled';
export type TaskStatus = 'planned' | 'awaiting_approval' | 'approved' | 'running' | 'blocked' | 'under_review' | 'completed' | 'failed' | 'cancelled';
export type ProjectStatus = 'planned' | 'awaiting_approval' | 'approved' | 'rejected' | 'running' | 'blocked' | 'under_review' | 'completed' | 'failed' | 'cancelled';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'modification_requested';
export type ApprovalRequestType = 'project_start' | 'task_assign' | 'model_change' | 'worktree_add' | 'cost_exceed' | 'other';

export interface Agent {
  id: string;
  officeId: string;
  seatId: string;
  name: string;
  role: string;
  model: string;
  specialty: string;
  status: AgentStatus;
  provider: string;
  avatar: string;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  officeId: string;
  name: string;
  folderPath: string;
  objective: string;
  status: ProjectStatus;
  ceoApproved: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Task {
  id: string;
  projectId: string;
  agentId: string | null;
  title: string;
  description: string;
  status: TaskStatus;
  priority: number;
  dependsOn: string[];
  branch?: string;
  worktree?: string;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
}

export interface Approval {
  id: string;
  officeId: string;
  projectId: string | null;
  requestingAgent: string;
  requestType: ApprovalRequestType;
  description: string;
  reason: string;
  expectedOutcome: string;
  estimatedCost: string;
  status: ApprovalStatus;
  decidedBy: string | null;
  decidedAt: number | null;
  createdAt: number;
}

export interface Message {
  id: string;
  officeId: string;
  fromAgent: string;
  toAgent: string;
  threadId: string;
  subject: string;
  payload: Record<string, unknown>;
  read: boolean;
  createdAt: number;
}

export interface AuditEntry {
  id: string;
  officeId: string;
  actor: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, unknown>;
  timestamp: number;
}

export interface TokenRecord {
  id: number;
  officeId: string;
  agentId: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  recordedAt: number;
}

export interface TokenSummary {
  agentId: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
}

export interface DAGNode {
  id: string;
  label: string;
  status: string;
  agentId: string | null;
  dependsOn: string[];
}

export interface DAGEdge {
  from: string;
  to: string;
}

export interface DAGGraph {
  nodes: DAGNode[];
  edges: DAGEdge[];
}

export interface OfficeInfo {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

export const SPECIALTY_PRESETS = [
  { label: 'CEO / Strategy', value: 'ceo_strategy', models: ['claude-3-5-sonnet', 'gpt-4o'] },
  { label: 'Backend Engineer', value: 'backend', models: ['claude-3-5-sonnet', 'gpt-4o', 'codellama'] },
  { label: 'Frontend Engineer', value: 'frontend', models: ['claude-3-5-sonnet', 'gpt-4o'] },
  { label: 'DevOps / Infra', value: 'devops', models: ['claude-3-5-sonnet', 'gpt-4o'] },
  { label: 'QA / Testing', value: 'qa', models: ['claude-3-5-sonnet', 'gpt-4o'] },
  { label: 'Product Manager', value: 'product', models: ['claude-3-5-sonnet', 'gpt-4o'] },
  { label: 'Security Review', value: 'security', models: ['claude-3-5-sonnet', 'gpt-4o'] },
] as const;

export const MODEL_PRESETS = ['claude-3-5-sonnet', 'gpt-4o', 'codellama', 'local-llm'] as const;

export const DEFAULT_SEATS = ['PC-01', 'PC-02', 'PC-03', 'PC-04', 'PC-05', 'PC-06', 'PC-07', 'PC-08'];

export const CEO_SEAT = '👑 CEO';

export const BREAK_ROOM_ITEMS = [
  { id: 'coffee', name: 'Coffee', price: '$2', icon: '☕' },
  { id: 'redbull', name: 'Red Bull', price: '$4', icon: '🥤' },
  { id: 'monster', name: 'Monster', price: '$4', icon: '🥤' },
] as const;

export interface CreateAgentInput {
  seatId: string;
  name: string;
  role: string;
  model: string;
  specialty: string;
  provider?: string;
  avatar?: string;
}

export interface CreateProjectInput {
  name: string;
  folderPath: string;
  objective: string;
}

export interface CreateTaskInput {
  projectId: string;
  agentId: string | null;
  title: string;
  description: string;
  priority?: number;
  dependsOn?: string[];
}

export interface CreateMessageInput {
  fromAgent: string;
  toAgent: string;
  threadId: string;
  subject: string;
  payload?: Record<string, unknown>;
}

export interface CreateApprovalInput {
  projectId: string | null;
  requestingAgent: string;
  requestType: ApprovalRequestType;
  description: string;
  reason: string;
  expectedOutcome: string;
  estimatedCost?: string;
}

export type Invoke = (channel: string, ...args: unknown[]) => Promise<unknown>;
export type Send = (channel: string, data: unknown) => void;
