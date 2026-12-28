import React, { useCallback, useEffect, useRef, useState } from 'react';
import { store, useOfficeStore, OfficeState } from './store';
import { Office3DScene } from './components/Office3D';
import type { Agent, Project, Task, Approval, Message, OfficeInfo, CreateAgentInput, CreateTaskInput, CreateApprovalInput, CreateProjectInput } from './types';

// ---------------------------------------------------------------
// Shared UI primitives
// ---------------------------------------------------------------
function Button({ children, className = '', onClick, disabled }: { children: React.ReactNode; className?: string; onClick?: () => void; disabled?: boolean }) {
  return (
    <button className={`btn ${className}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}
function PrimaryButton({ children, className = '', onClick, disabled }: { children: React.ReactNode; className?: string; onClick?: () => void; disabled?: boolean }) {
  return <Button className={`btn-primary ${className}`} onClick={onClick} disabled={disabled}>{children}</Button>;
}
function CEOButton({ children, className = '', onClick, disabled }: { children: React.ReactNode; className?: string; onClick?: () => void; disabled?: boolean }) {
  return <Button className={`btn-ceo ${className}`} onClick={onClick} disabled={disabled}>{children}</Button>;
}
function DangerButton({ children, className = '', onClick, disabled }: { children: React.ReactNode; className?: string; onClick?: () => void; disabled?: boolean }) {
  return <Button className={`btn-danger ${className}`} onClick={onClick} disabled={disabled}>{children}</Button>;
}
function Input({ value, onChange, placeholder, type = 'text', className = '' }: { value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string; type?: string; className?: string }) {
  return <input className={`input ${className}`} value={value} onChange={onChange} placeholder={placeholder} type={type} />;
}
function Select({ value, onChange, options, className = '' }: { value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; options: { label: string; value: string }[]; className?: string }) {
  return (
    <select className={`select ${className}`} value={value} onChange={onChange}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
function Badge({ children, className = '', style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return <span className={`badge ${className}`} style={style}>{children}</span>;
}
function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}
function Section({ title, children, className = '' }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`section ${className}`}>
      {title && <div className="section-title">{title}</div>}
      {children}
    </div>
  );
}
function Avatar({ char, className = '' }: { char: string; className?: string }) {
  return <span className={`avatar ${className}`}>{char}</span>;
}

function statusColor(status: string) {
  switch (status) {
    case 'idle': return '#64748b';
    case 'planned': return '#94a3b8';
    case 'awaiting_approval': return '#f59e0b';
    case 'approved': return '#3b82f6';
    case 'running': return '#10b981';
    case 'blocked': return '#ef4444';
    case 'under_review': return '#8b5cf6';
    case 'completed': return '#22c55e';
    case 'failed': return '#dc2626';
    case 'cancelled': return '#64748b';
    default: return '#64748b';
  }
}

function formatTime(ts: number | null | undefined) {
  if (!ts) return '—';
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ---------------------------------------------------------------
// Assignment Modal
// ---------------------------------------------------------------
function AssignmentModal({ open, onClose, onConfirm, seats, agents }: { open: boolean; onClose: () => void; onConfirm: (vals: any) => void; seats: string[]; agents: Agent[] }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Engineer');
  const [model, setModel] = useState('sonnet-3-5');
  const [specialty, setSpecialty] = useState('backend');
  const [provider, setProvider] = useState('local');
  const [avatar, setAvatar] = useState('🤖');
  const [seat, setSeat] = useState(seats[0] || '');

  const taken = new Set(agents.map(a => a.seatId));
  const freeSeats = seats.filter(s => !taken.has(s));

  const avatars = ['🤖', '👩‍💻', '👨‍💻', '🧑‍🔬', '🧠', '🦾', '🕵️', '🎯', '🛡️', '🚀', '🐙', '🎨'];

  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Assign Agent to Workstation</h3>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-field">
            <label>Seat</label>
            <Select value={seat} onChange={e => setSeat(e.target.value)} options={freeSeats.map(s => ({ label: s, value: s }))} />
            {freeSeats.length === 0 && <span className="hint">No free seats.</span>}
          </div>
          <div className="form-field">
            <label>Name</label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Maya" />
          </div>
          <div className="form-field">
            <label>Role</label>
            <Input value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Backend Engineer" />
          </div>
          <div className="form-field">
            <label>Model</label>
            <Select value={model} onChange={e => setModel(e.target.value)} options={['sonnet-3-5', 'gpt-4o', 'codellama', 'local-llm'].map(m => ({ label: m, value: m }))} />
          </div>
          <div className="form-field">
            <label>Specialty</label>
            <Select value={specialty} onChange={e => setSpecialty(e.target.value)} options={['ceo_strategy', 'backend', 'frontend', 'devops', 'qa', 'product', 'security'].map(s => ({ label: s.replace(/_/g, ' '), value: s }))} />
          </div>
          <div className="form-field">
            <label>Provider</label>
            <Select value={provider} onChange={e => setProvider(e.target.value)} options={['local', 'anthropic', 'openai'].map(p => ({ label: p, value: p }))} />
          </div>
          <div className="form-field">
            <label>Avatar</label>
            <div className="avatar-picker" onClick={e => { const t = (e.target as HTMLElement).closest('.av'); if (t) setAvatar(t.textContent || '🤖'); }}>
              {avatars.map(a => <span key={a} className={`av ${avatar === a ? 'av-active' : ''}`}>{a}</span>)}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <Button onClick={onClose}>Cancel</Button>
          <PrimaryButton onClick={() => { if (seat && name) onConfirm({ seatId: seat, name, role, model, specialty, provider, avatar }); }} disabled={!seat || !name}>Assign</PrimaryButton>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// New Office Modal
// ---------------------------------------------------------------
function NewOfficeModal({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: (name: string) => void }) {
  const [name, setName] = useState('');
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h3>New Office</h3><button className="btn-close" onClick={onClose}>✕</button></div>
        <div className="modal-body">
          <div className="form-field">
            <label>Office name</label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Acme AI" />
          </div>
        </div>
        <div className="modal-footer">
          <Button onClick={onClose}>Cancel</Button>
          <PrimaryButton onClick={() => { if (name.trim()) onConfirm(name.trim()); }} disabled={!name.trim()}>Create</PrimaryButton>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// Workstation Inspector
// ---------------------------------------------------------------
function WorkstationInspector({ agent, onUpdate, onDelete }: { agent: Agent | null; onUpdate: (id: string, updates: Partial<Agent>) => void; onDelete: (id: string) => void }) {
  if (!agent) return <div className="inspector-empty">Select a workstation to inspect its agent.</div>;
  const [fields, setFields] = useState({ name: agent.name, role: agent.role, model: agent.model, specialty: agent.specialty, provider: agent.provider, avatar: agent.avatar, status: agent.status });
  return (
    <div className="inspector-panel">
      <div className="inspector-header">
        <Avatar char={agent.avatar} className="inspector-avatar" />
        <div>
          <div className="inspector-name">{agent.name}</div>
          <div className="inspector-seat">Seat {agent.seatId} · {agent.role}</div>
        </div>
      </div>
      <Section title="Status">
        <Badge className={`badge-${agent.status}`} style={{ background: statusColor(agent.status) }}>{agent.status.replace(/_/g, ' ')}</Badge>
      </Section>
      <Section title="Details">
        <div className="form-field">
          <label>Name</label>
          <Input value={fields.name} onChange={e => setFields({ ...fields, name: e.target.value })} />
        </div>
        <div className="form-field">
          <label>Role</label>
          <Input value={fields.role} onChange={e => setFields({ ...fields, role: e.target.value })} />
        </div>
        <div className="form-field">
          <label>Model</label>
          <Select value={fields.model} onChange={e => setFields({ ...fields, model: e.target.value })} options={['sonnet-3-5', 'gpt-4o', 'codellama', 'local-llm'].map(m => ({ label: m, value: m }))} />
        </div>
        <div className="form-field">
          <label>Specialty</label>
          <Select value={fields.specialty} onChange={e => setFields({ ...fields, specialty: e.target.value })} options={['ceo_strategy', 'backend', 'frontend', 'devops', 'qa', 'product', 'security'].map(s => ({ label: s.replace(/_/g, ' '), value: s }))} />
        </div>
        <div className="form-field">
          <label>Provider</label>
          <Select value={fields.provider} onChange={e => setFields({ ...fields, provider: e.target.value })} options={['local', 'anthropic', 'openai'].map(p => ({ label: p, value: p }))} />
        </div>
        <div className="form-field">
          <label>Avatar</label>
          <Input value={fields.avatar} onChange={e => setFields({ ...fields, avatar: e.target.value })} />
        </div>
      </Section>
      <div className="inspector-actions">
        <PrimaryButton onClick={() => onUpdate(agent.id, { name: fields.name, role: fields.role, model: fields.model, specialty: fields.specialty, provider: fields.provider, avatar: fields.avatar, status: fields.status }) }>Save</PrimaryButton>
        <DangerButton onClick={() => { if (window.confirm(`Remove ${agent.name} from seat ${agent.seatId}?`)) onDelete(agent.id); }}>Remove Agent</DangerButton>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// Office Canvas (round-table floor)
// ---------------------------------------------------------------
function OfficeCanvas({ agents, onCreateAgent, onUpdateAgent, onDeleteAgent, office }: { agents: Agent[]; onCreateAgent: (input: CreateAgentInput) => void; onUpdateAgent: (id: string, u: Partial<Agent>) => void; onDeleteAgent: (id: string) => void; office: OfficeInfo | null }) {
  const seats = ['👑 CEO', 'PC-01', 'PC-02', 'PC-03', 'PC-04', 'PC-05', 'PC-06', 'PC-07', 'PC-08'];
  const [modal, setModal] = useState(false);
  const [selected, setSelected] = useState<Agent | null>(null);

  useEffect(() => {
    const unsub = store.subscribe(() => setSelected(null));
    return unsub;
  }, []);

  const agentBySeat = Object.fromEntries(agents.map(a => [a.seatId, a]));

  return (
    <div className="office-canvas">
      <div className="canvas-toolbar">
        <h2>{office?.name || 'Office'} — Floor Plan</h2>
        <PrimaryButton onClick={() => { setSelected(null); setModal(true); }} disabled={seats.every(s => agentBySeat[s])}>Assign Agent to Empty Seat</PrimaryButton>
      </div>
      <div className="round-table">
        {seats.map(seatId => {
          const agent = agentBySeat[seatId];
          const isCEO = seatId === '👑 CEO';
          return (
            <div key={seatId} className={`workstation ${isCEO ? 'ceo-seat' : ''} ${agent ? 'occupied' : 'empty'} ${selected?.id === agent?.id ? 'selected' : ''}`} onClick={() => {
              if (agent) { setSelected(agent); setModal(false); }
              else { setSelected(null); setModal(true); }
            }}>
              <div className="seat-label">{seatId}</div>
              {agent ? (
                <>
                  <Avatar char={agent.avatar} className="workstation-avatar" />
                  <div className="workstation-name">{agent.name}</div>
                  <div className="workstation-role">{agent.role}</div>
                  <Badge className={`seat-badge ${agent.status}`} style={{ background: statusColor(agent.status) }}>{agent.status.replace(/_/g, ' ')}</Badge>
                </>
              ) : (
                <div className="empty-seat">+ Assign</div>
              )}
            </div>
          );
        })}
      </div>
      <WorkstationInspector agent={selected} onUpdate={onUpdateAgent} onDelete={onDeleteAgent} />
      <AssignmentModal open={modal} onClose={() => setModal(false)} onConfirm={async (vals: any) => {
        setModal(false);
        try { await onCreateAgent(vals); } catch (e) { alert(String(e)); }
      }} seats={seats} agents={agents} />
    </div>
  );
}

// ---------------------------------------------------------------
// Approval Gate
// ---------------------------------------------------------------
function ApprovalGate({ approvals, officeId, onDecide, onCreate }: { approvals: Approval[]; officeId: string | null; onDecide: (id: string, decision: string) => void; onCreate: (input: CreateApprovalInput) => void }) {
  const [pendingOnly, setPendingOnly] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ projectId: '', requestingAgent: 'CEO', requestType: 'project_start' as const, description: '', reason: '', expectedOutcome: '', estimatedCost: '0' });
  const filtered = pendingOnly ? approvals.filter(a => a.status === 'pending') : approvals;
  return (
    <div className="approval-gate">
      <div className="gate-toolbar">
        <h2>CEO Approval Gate</h2>
        <label className="toggle"><input type="checkbox" checked={pendingOnly} onChange={e => setPendingOnly(e.target.checked)} /> Pending only</label>
        {officeId ? <CEOButton onClick={() => setShowCreate(true)}>Request Approval</CEOButton> : null}
      </div>
      <div className="gate-list">
        {filtered.length === 0 ? <div className="empty">No approvals.</div> : (
          <table className="approvals-table">
            <thead><tr><th>Request</th><th>Type</th><th>Agent</th><th>Status</th><th>Cost</th><th>Created</th><th>Decision</th></tr></thead>
            <tbody>
              {filtered.map(a => (
                <tr key={a.id} className={`approval-card status-${a.status}`}>
                  <td>{a.description}</td>
                  <td><Badge>{a.requestType.replace(/_/g, ' ')}</Badge></td>
                  <td>{a.requestingAgent}</td>
                  <td><Badge className={`badge-${a.status}`}>{a.status}</Badge></td>
                  <td>${a.estimatedCost}</td>
                  <td>{formatTime(a.createdAt)}</td>
                  <td>
                    {a.status === 'pending' ? (
                      <div className="decision-actions">
                        <Button onClick={() => onDecide(a.id, 'approved')}>Approve</Button>
                        <Button onClick={() => onDecide(a.id, 'rejected')}>Reject</Button>
                        <Button onClick={() => onDecide(a.id, 'modification_requested')}>Modification</Button>
                      </div>
                    ) : `Decided: ${a.status}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>New Approval Request</h3><button className="btn-close" onClick={() => setShowCreate(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-field"><label>Project Id</label><Input value={form.projectId} onChange={e => setForm({ ...form, projectId: e.target.value })} /></div>
              <div className="form-field"><label>Description</label><Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-field"><label>Reason</label><Input value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} /></div>
              <div className="form-field"><label>Expected Outcome</label><Input value={form.expectedOutcome} onChange={e => setForm({ ...form, expectedOutcome: e.target.value })} /></div>
              <div className="form-field"><label>Type</label><Select value={form.requestType} onChange={e => setForm({ ...form, requestType: e.target.value as any })} options={['project_start','task_assign','model_change','worktree_add','cost_exceed','other'].map(t => ({ label: t.replace(/_/g,' '), value: t }))} /></div>
              <div className="form-field"><label>Estimated Cost ($)</label><Input value={form.estimatedCost} onChange={e => setForm({ ...form, estimatedCost: e.target.value })} type="number" /></div>
            </div>
            <div className="modal-footer">
              <Button onClick={() => setShowCreate(false)}>Cancel</Button>
              <CEOButton disabled={!officeId} onClick={async () => {
                setShowCreate(false);
                try { await onCreate({ projectId: form.projectId || null, requestingAgent: form.requestingAgent, requestType: form.requestType, description: form.description, reason: form.reason, expectedOutcome: form.expectedOutcome, estimatedCost: form.estimatedCost }); } catch (e) { alert(String(e)); }
              }}>Submit</CEOButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------
// Task Board (kanban)
// ---------------------------------------------------------------
const COLUMNS: { key: Task['status']; label: string }[] = [
  { key: 'planned', label: 'Planned' },
  { key: 'awaiting_approval', label: 'Awaiting Approval' },
  { key: 'approved', label: 'Approved' },
  { key: 'running', label: 'Running' },
  { key: 'blocked', label: 'Blocked' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'completed', label: 'Completed' },
  { key: 'failed', label: 'Failed' },
  { key: 'cancelled', label: 'Cancelled' },
];

function TaskBoard({ tasks, agents, projectId, onCreateTask, onUpdateTask }: { tasks: Task[]; agents: Agent[]; projectId: string; onCreateTask: (input: CreateTaskInput) => void; onUpdateTask: (id: string, u: Partial<Task>) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', agentId: '' as string, priority: 0 as number, dependsOn: '' as string });
  const agentMap = Object.fromEntries(agents.map(a => [a.id, a.name]));
  const [statusPicker, setStatusPicker] = useState<{ id: string; status: string } | null>(null);
  return (
    <div className="taskboard">
      <div className="board-toolbar">
        <h2>Task Board</h2>
        <PrimaryButton onClick={() => setShowForm(!showForm)}>{showForm ? 'Hide' : 'New Task'}</PrimaryButton>
      </div>
      <div className="kanban">
        {COLUMNS.map(col => {
          const colTasks = tasks.filter(t => t.status === col.key);
          return (
            <div key={col.key} className="kanban-col">
              <div className="kanban-col-header">
                <div className="kanban-col-title">{col.label}</div>
                <Badge className="kanban-col-count">{colTasks.length}</Badge>
              </div>
              <div className="kanban-col-cards">
                {colTasks.map(t => (
                  <div key={t.id} className="kanban-card" onClick={() => setStatusPicker({ id: t.id, status: t.status })}>
                    <div className="card-title">{t.title}</div>
                    <div className="card-meta">{t.agentId ? `Agent: ${agentMap[t.agentId] || '—'}` : 'Unassigned'}</div>
                    <div className="card-deps">{t.dependsOn.length ? `Depends: ${t.dependsOn.join(', ')}` : ''}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {statusPicker && (
        <div className="modal-overlay" onClick={() => setStatusPicker(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Change Task Status</h3><button className="btn-close" onClick={() => setStatusPicker(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-field">
                <label>New status</label>
                <Select value={statusPicker.status} onChange={e => setStatusPicker({ ...statusPicker, status: e.target.value as Task['status'] })} options={COLUMNS.map(c => ({ label: c.label, value: c.key }))} />
              </div>
            </div>
            <div className="modal-footer">
              <Button onClick={() => setStatusPicker(null)}>Cancel</Button>
              <PrimaryButton onClick={async () => {
                setStatusPicker(null);
                try { await onUpdateTask(statusPicker.id, { status: statusPicker.status as Task['status'] }); } catch (e) { alert(String(e)); }
              }}>Save</PrimaryButton>
            </div>
          </div>
        </div>
      )}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>New Task</h3><button className="btn-close" onClick={() => setShowForm(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-field"><label>Title</label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-field"><label>Description</label><Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-field"><label>Assignee</label><Select value={form.agentId} onChange={e => setForm({ ...form, agentId: e.target.value })} options={[{ label: 'Unassigned', value: '' }, ...agents.map(a => ({ label: a.name, value: a.id }))]} /></div>
              <div className="form-field"><label>Priority</label><Input value={String(form.priority)} onChange={e => setForm({ ...form, priority: Number(e.target.value) || 0 })} type="number" /></div>
              <div className="form-field"><label>Depends On (task ids, comma-sep)</label><Input value={form.dependsOn} onChange={e => setForm({ ...form, dependsOn: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <Button onClick={() => setShowForm(false)}>Cancel</Button>
              <PrimaryButton onClick={async () => {
                setShowForm(false);
                try { await onCreateTask({ projectId, title: form.title, description: form.description, agentId: form.agentId || null, priority: form.priority, dependsOn: form.dependsOn.split(',').map(s => s.trim()).filter(Boolean) }); } catch (e) { alert(String(e)); }
              }}>Create</PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------
// Break Room
// ---------------------------------------------------------------
function BreakRoom() {
  const items = [
    { id: 'coffee', name: 'Coffee', price: '$2', icon: '☕' },
    { id: 'redbull', name: 'Red Bull', price: '$4', icon: '🥤' },
    { id: 'monster', name: 'Monster', price: '$4', icon: '🥤' },
  ];
  return (
    <div className="break-room">
      <h2>Break Room ☕</h2>
      <div className="vending-machine">
        {items.map(it => (
          <div key={it.id} className="vending-slot">
            <div className="vending-item">
              <div className="vending-icon">{it.icon}</div>
              <div className="vending-name">{it.name}</div>
              <div className="vending-price">{it.price}</div>
            </div>
            <Button className="vend-btn">Buy</Button>
          </div>
        ))}
      </div>
      <div className="chatter">
        <h3>Water cooler</h3>
        <div className="chatter-msg"><strong>PC-03:</strong> Anyone got a spare GPU?</div>
        <div className="chatter-msg"><strong>CEO:</strong> Approvals first, hardware later.</div>
        <div className="chatter-msg"><strong>PC-01:</strong> Coffee's on me.</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
// App shell
// ---------------------------------------------------------------
type View = '3d' | 'floor' | 'approvals' | 'tasks' | 'break';

export default function App() {
  const { state, ...actions } = useOfficeStore();
  const office = state.officeInfo;
  const officeId = state.officeId;

  const [view, setView] = useState<View>('3d');
  const [newOffice, setNewOffice] = useState(false);
  const [agentCount, setAgentCount] = useState(4);

  const onCreateAgent = useCallback(async (input: CreateAgentInput) => {
    try { await actions.createAgent(input); } catch (e) { alert(String(e)); }
  }, [actions]);

  const onUpdateAgent = useCallback(async (id: string, u: Partial<Agent>) => {
    try { await actions.updateAgent(id, u); } catch (e) { alert(String(e)); }
  }, [actions]);

  const onDeleteAgent = useCallback(async (id: string) => {
    try { await actions.deleteAgent(id); } catch (e) { alert(String(e)); }
  }, [actions]);

  const onCreateOffice = useCallback(async (name: string) => {
    try { await actions.createOffice(name); setNewOffice(false); } catch (e) { alert(String(e)); }
  }, [actions]);

  const onSwitchOffice = useCallback(async (id: string) => {
    try { await actions.switchOffice(id); } catch (e) { alert(String(e)); }
  }, [actions]);

  const onDecideApproval = useCallback(async (id: string, decision: string) => {
    try { await actions.decideApproval(id, decision as any, 'CEO'); } catch (e) { alert(String(e)); }
  }, [actions]);

  const onCreateApproval = useCallback(async (input: CreateApprovalInput) => {
    try { await actions.createApproval(input); } catch (e) { alert(String(e)); }
  }, [actions]);

  const onCreateTask = useCallback(async (input: CreateTaskInput) => {
    try { await actions.createTask(input); } catch (e) { alert(String(e)); }
  }, [actions]);

  const onUpdateTask = useCallback(async (id: string, u: Partial<Task>) => {
    try { await actions.updateTask(id, u); } catch (e) { alert(String(e)); }
  }, [actions]);

  const projectId = state.projects[0]?.id || '';

  return (
    <div className="app">
      <div className="topbar">
        <div className="brand">🏢 AI Office</div>
        <div className="topbar-controls">
          {officeId ? (
            <Select value={officeId} onChange={e => onSwitchOffice(e.target.value)} options={state.offices.map(o => ({ label: o.name, value: o.id }))} />
          ) : <span className="hint">No office yet</span>}
          <Button onClick={() => setNewOffice(true)}>New Office</Button>
        </div>
      </div>
      <NewOfficeModal open={newOffice} onClose={() => setNewOffice(false)} onConfirm={onCreateOffice} />
      <div className="body">
        <aside className="sidebar">
          <div className="sidebar-nav">
            <nav>
              <button className={`nav-item ${view === '3d' ? 'active' : ''}`} onClick={() => setView('3d')}>3D Office</button>
              <button className={`nav-item ${view === 'floor' ? 'active' : ''}`} onClick={() => setView('floor')}>Floor Plan</button>
              <button className={`nav-item ${view === 'approvals' ? 'active' : ''}`} onClick={() => setView('approvals')}>CEO Approvals</button>
              <button className={`nav-item ${view === 'tasks' ? 'active' : ''}`} onClick={() => setView('tasks')}>Task Board</button>
              <button className={`nav-item ${view === 'break' ? 'active' : ''}`} onClick={() => setView('break')}>Break Room</button>
            </nav>
            <div className="agent-count-control">
              <label>Workers: {agentCount}</label>
              <input type="range" min={1} max={8} value={agentCount} onChange={e => setAgentCount(Number(e.target.value))} />
            </div>
          </div>
          <div className="sidebar-stats">
            <div className="stat"><div className="stat-value">{state.agents.length}</div><div className="stat-label">Agents</div></div>
            <div className="stat"><div className="stat-value">{state.projects.length}</div><div className="stat-label">Projects</div></div>
            <div className="stat"><div className="stat-value">{state.tasks.length}</div><div className="stat-label">Tasks</div></div>
            <div className="stat"><div className="stat-value">{state.approvals.filter(a => a.status === 'pending').length}</div><div className="stat-label">Pending Approvals</div></div>
          </div>
        </aside>
        <main className="main-panel">
          {view === '3d' && <div className="office-3d-container"><Office3DScene agentCount={agentCount} /></div>}
          {view === 'floor' && <OfficeCanvas agents={state.agents} onCreateAgent={onCreateAgent} onUpdateAgent={onUpdateAgent} onDeleteAgent={onDeleteAgent} office={office} />}
          {view === 'approvals' && <ApprovalGate approvals={state.approvals} officeId={officeId} onDecide={onDecideApproval} onCreate={onCreateApproval} />}
          {view === 'tasks' && <TaskBoard tasks={state.tasks} agents={state.agents} projectId={projectId} onCreateTask={onCreateTask} onUpdateTask={onUpdateTask} />}
          {view === 'break' && <BreakRoom />}
        </main>
      </div>
    </div>
  );
}
