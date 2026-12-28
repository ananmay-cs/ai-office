// Preload script — bridges Electron main IPC to the renderer via contextBridge
const { contextBridge, ipcRenderer } = require('electron');

const channels = {
  // Offices
  'office:list': true,
  'office:create': true,
  'office:get': true,
  // Agents
  'agent:list': true,
  'agent:create': true,
  'agent:update': true,
  'agent:delete': true,
  // Projects
  'project:list': true,
  'project:create': true,
  'project:approve': true,
  'project:reject': true,
  // Tasks
  'task:list': true,
  'task:create': true,
  'task:update': true,
  'dag:ready': true,
  'dag:graph': true,
  // Approvals
  'approval:list': true,
  'approval:create': true,
  'approval:decide': true,
  // Messages
  'message:list': true,
  'message:send': true,
  // Tokens
  'tokens:record': true,
  'tokens:summary': true,
  // Audit
  'audit:list': true,
  // Git
  'git:status': true,
  'git:branch': true,
  'git:log': true,
  'git:worktree:add': true,
  // App info
  'app:info': true,
};

contextBridge.exposeInMainWorld('electronAPI', {
  invoke: (channel, ...args) => {
    if (!channels[channel]) {
      throw new Error(`IPC channel not allowed: ${channel}`);
    }
    return ipcRenderer.invoke(channel, ...args);
  },
  on: (channel, handler) => {
    const valid = ['message:received'];
    if (!valid.includes(channel)) {
      throw new Error(`IPC listener not allowed: ${channel}`);
    }
    const subscription = (event, data) => handler(data);
    ipcRenderer.on(channel, subscription);
    return { unsubscribe: () => ipcRenderer.removeListener(channel, subscription) };
  },
  send: (channel, data) => {
    if (channel !== 'message:send') throw new Error(`Send not allowed: ${channel}`);
    ipcRenderer.send(channel, data);
  },
});
