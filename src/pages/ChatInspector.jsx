import { useEffect, useState } from 'react';
import { tenantsApi, chatInspectApi } from '../lib/endpoints';

// Cross-tenant chat oversight for the product owner. Pick a tenant → list its
// conversations → open any one read-only, with full history (soft-deleted
// messages included, flagged). Every open is audited server-side to
// platform_audit_log, and the peek writes nothing to the tenant, so the tenant
// users never see it. No composer, ever.
const fmt = (d) => (d ? new Date(d).toLocaleString() : '—');
const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');

export default function ChatInspector() {
  const [tenants, setTenants] = useState([]);
  const [tenantId, setTenantId] = useState('');
  const [list, setList] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [active, setActive] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    tenantsApi.list({ limit: 200 }).then((r) => setTenants(r?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!tenantId) { setList([]); setActive(null); setDetail(null); return; }
    setLoadingList(true); setError(''); setActive(null); setDetail(null);
    chatInspectApi.conversations(tenantId, { limit: 200 })
      .then((r) => setList(r?.data || []))
      .catch((e) => setError(e?.message || 'Failed to load'))
      .finally(() => setLoadingList(false));
  }, [tenantId]);

  const open = (id) => {
    setActive(id); setDetail(null);
    chatInspectApi.conversation(tenantId, id, { limit: 200 })
      .then((r) => setDetail(r?.data || { messages: [] }))
      .catch((e) => setError(e?.message || 'Failed to open'));
  };

  return (
    <div style={{ padding: 20 }}>
      <h1 style={{ marginBottom: 4 }}>Chat Inspector</h1>
      <p style={{ color: '#6b7280', marginTop: 0, fontSize: 13 }}>
        Read-only view into a tenant&apos;s staff chat. Opening a conversation is recorded in the platform audit log. Nothing is written to the tenant.
      </p>

      <select value={tenantId} onChange={(e) => setTenantId(e.target.value)}
        style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #e5e7eb', minWidth: 280, marginBottom: 16 }}>
        <option value="">Select a tenant…</option>
        {tenants.map((t) => <option key={t.id} value={t.id}>{t.name || t.slug}</option>)}
      </select>

      {error && <div style={{ color: '#b91c1c', marginBottom: 12 }}>{error}</div>}

      {tenantId && (
        <div style={{ display: 'flex', gap: 16, height: '70vh', border: '1px solid #e5e7eb', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ width: 320, borderRight: '1px solid #e5e7eb', overflowY: 'auto', background: '#fafafa' }}>
            {loadingList && <div style={{ padding: 16, color: '#9ca3af' }}>Loading…</div>}
            {list.map((c) => (
              <div key={c.id} onClick={() => open(c.id)}
                style={{ padding: '12px 14px', cursor: 'pointer', borderBottom: '1px solid #f0f0f0', background: c.id === active ? '#eef2ff' : 'transparent' }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{c.name || (c.kind === 'dm' ? 'Direct message' : 'Group')}</div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>{c.member_count} members · {fmt(c.last_message_at || c.updated_at)}</div>
              </div>
            ))}
            {!loadingList && list.length === 0 && <div style={{ padding: 16, color: '#9ca3af' }}>No conversations</div>}
          </div>

          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <div style={{ background: '#2b2b3a', color: '#fff', fontSize: 11, fontWeight: 700, textAlign: 'center', padding: 5, letterSpacing: '.4px' }}>READ-ONLY OVERSIGHT</div>
            {detail ? (
              <>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid #e5e7eb' }}>
                  <div style={{ fontWeight: 700 }}>{detail.conversation?.name || (detail.conversation?.kind === 'dm' ? 'Direct message' : 'Group')}</div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>{(detail.members || []).map((m) => `${m.name}${m.left_at ? ' (left)' : ''}`).join(', ')}</div>
                </div>
                <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(detail.messages || []).map((m) => (
                    <div key={m.id} style={{ maxWidth: 560 }}>
                      <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 2 }}>
                        <strong>{m.sender_name || 'Unknown'}</strong> · {fmtTime(m.created_at)}
                        {m.edited_at && <span style={{ fontStyle: 'italic' }}> · edited</span>}
                        {m.deleted_at && <span style={{ color: '#b91c1c', fontWeight: 700 }}> · DELETED</span>}
                      </div>
                      <div style={{ background: m.deleted_at ? '#fef2f2' : '#f3f4f6', border: m.deleted_at ? '1px dashed #fca5a5' : 'none', padding: '8px 12px', borderRadius: 10, fontSize: 14, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                        {m.kind === 'text' && (m.body || '')}
                        {m.kind === 'image' && '📷 Photo'}
                        {m.kind === 'voice' && '🎤 Voice message'}
                        {m.kind === 'lead' && `👤 Shared lead (${m.shared_lead_id})`}
                        {m.kind === 'system' && <em>{m.body}</em>}
                      </div>
                    </div>
                  ))}
                  {(detail.messages || []).length === 0 && <div style={{ color: '#9ca3af' }}>No messages</div>}
                </div>
              </>
            ) : (
              <div style={{ flex: 1, display: 'grid', placeItems: 'center', color: '#9ca3af' }}>
                {active ? 'Loading…' : 'Select a conversation to review.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
