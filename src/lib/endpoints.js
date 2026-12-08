import { api, auth } from './api';

export const authApi = {
  login: ({ email, password }) => api.post('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

// Platform-level (product_owner / support_admin scope)
export const tenantsApi = {
  list: (params) => api.get('/platform/tenants', params),
  get: (id) => api.get(`/platform/tenants/${id}`),
  create: (body) => api.post('/platform/tenants', body),
  update: (id, body) => api.put(`/platform/tenants/${id}`, body),
  suspend: (id) => api.post(`/platform/tenants/${id}/suspend`),
  resume: (id) => api.post(`/platform/tenants/${id}/resume`),
  // Soft-delete: marks deleted_at + status='cancelled'. The underlying
  // tenant_<slug> database is preserved for audit / recovery.
  delete: (id) => api.delete(`/platform/tenants/${id}`),
  // Org hierarchy of the tenant — owner → managers → counsellors as a tree.
  orgTree: (id) => api.get(`/platform/tenants/${id}/org-tree`),
  // How this tenant's users sign in: 'otp' | 'password' | 'both'.
  setAuthMode: (id, auth_mode) => api.put(`/platform/tenants/${id}/auth-mode`, { auth_mode }),
  // The tenant's super admin + whether a password is currently set. Never
  // returns the hash — there is no stored plaintext to show.
  admin: (id) => api.get(`/platform/tenants/${id}/admin`),
  // Set or rotate that admin's password. Omit `password` to have the server
  // generate one. The plaintext comes back ONCE and cannot be re-read.
  setAdminPassword: (id, password) => api.post(`/platform/tenants/${id}/admin/password`, password ? { password } : {}),
};

// Impersonation. tenantAdmin() starts an audited session as the tenant's own
// super admin and returns a one-time URL into their admin console — no
// password, and nothing replayable is stored server-side.
export const impersonationApi = {
  tenantAdmin: (tenant_id, reason) =>
    api.post('/platform/impersonate/tenant-admin', reason ? { tenant_id, reason } : { tenant_id }),
  sessions: (params) => api.get('/platform/impersonate/sessions', params),
};

export const platformUsersApi = {
  list: (params) => api.get('/platform/users', params),
  create: (body) => api.post('/platform/users', body),
  update: (id, body) => api.put(`/platform/users/${id}`, body),
};

export const auditLogApi = {
  list: (params) => api.get('/platform/audit-log', params),
};

// Danger Request Log — full cross-tenant API activity (product_owner only).
export const feedbackApi = {
  list: () => api.get('/platform/feedback'),
};

export const requestLogApi = {
  list: (params) => api.get('/platform/request-log', params),
  get: (id) => api.get(`/platform/request-log/${id}`),
  facets: () => api.get('/platform/request-log/facets'),
  // Cross-tenant API activity metrics for the live graphs.
  metrics: (window) => api.get('/platform/request-log/metrics', window ? { window } : undefined),
};

// Cross-tenant CHAT inspector (read-only, invisible, audited to
// platform_audit_log). Mirrors the lead inspector's shape.
export const chatInspectApi = {
  conversations: (tenantId, params) => api.get(`/platform/inspect/${tenantId}/chat/conversations`, params),
  conversation: (tenantId, conversationId, params) => api.get(`/platform/inspect/${tenantId}/chat/conversations/${conversationId}`, params),
};

// Cross-tenant lead inspector.
export const inspectApi = {
  searchLeads: (tenantId, params) => api.get(`/platform/inspect/${tenantId}/leads`, params),
  getLead: (tenantId, leadId) => api.get(`/platform/inspect/${tenantId}/leads/${leadId}`),
  bulkImports: (tenantId, params) => api.get(`/platform/inspect/${tenantId}/bulk-imports`, params),
  bulkImport: (tenantId, importId) => api.get(`/platform/inspect/${tenantId}/bulk-imports/${importId}`),
  // Restore a soft-deleted/merged-away lead, retiring the live duplicate that
  // blocks the phone-unique index. Returns { restored_lead_id, retired_lead_ids }.
  restoreLead: (tenantId, leadId) => api.post(`/platform/inspect/${tenantId}/leads/${leadId}/restore`),
};

// Cross-tenant WhatsApp console: view any tenant's messages, edit its config/
// webhook, manage its templates.
export const platformWhatsappApi = {
  settings: (tenantId) => api.get(`/platform/whatsapp/${tenantId}/settings`),
  saveSettings: (tenantId, body) => api.put(`/platform/whatsapp/${tenantId}/settings`, body),
  deleteSettings: (tenantId) => api.delete(`/platform/whatsapp/${tenantId}/settings`),
  chats: (tenantId) => api.get(`/platform/whatsapp/${tenantId}/chats`),
  messages: (tenantId, phone) => api.get(`/platform/whatsapp/${tenantId}/chats/${encodeURIComponent(phone)}/messages`),
  templates: (tenantId) => api.get(`/platform/whatsapp/${tenantId}/templates`),
  addTemplate: (tenantId, body) => api.post(`/platform/whatsapp/${tenantId}/templates`, body),
  deleteTemplate: (tenantId, id) => api.delete(`/platform/whatsapp/${tenantId}/templates/${id}`),
  webhookLogs: (tenantId, params) => api.get(`/platform/whatsapp/${tenantId}/webhook-logs`, params),
  webhookLogStats: (tenantId) => api.get(`/platform/whatsapp/${tenantId}/webhook-log-stats`),
};

export const platformFacebookApi = {
  webhookEvents: (tenantId, params) => api.get(`/platform/facebook/${tenantId}/webhook-events`, params),
  webhookEventStats: (tenantId) => api.get(`/platform/facebook/${tenantId}/webhook-event-stats`),
};

export const plansApi = {
  list: () => api.get('/platform/plans'),
};

// Android app ("CloseFlow") adoption funnel: downloads, installs, app logins.
export const appMetricsApi = {
  get: () => api.get('/platform/app-metrics'),
};

// Recorder-app rollout: APK account setups + per-number upload counts.
export const recorderMetricsApi = {
  get: () => api.get('/platform/recorder-metrics'),
  // Ask a specific handset to upload everything it has. These phones have no
  // push channel, so this only stamps a request — the device collects it on
  // its next heartbeat (up to ~15 min) and reports the result back.
  requestSync: (tenantId, deviceId) =>
    api.post(`/platform/recorder-metrics/tenants/${tenantId}/devices/${deviceId}/request-sync`),
};

export const supportTicketsApi = {
  list: (params) => api.get('/platform/tickets', params),
  get: (id) => api.get(`/platform/tickets/${id}`),
  update: (id, body) => api.patch(`/platform/tickets/${id}`, body),
  comment: (id, body) => api.post(`/platform/tickets/${id}/comments`, body),
};

export { auth };
