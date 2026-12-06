// Android app ("CloseFlow") adoption for the product owner — a three-stage
// funnel per tenant:
//   Downloads  → web taps on "Download the app" (download-intent; the OS
//                install itself is invisible to us)
//   Installed  → phones registered for push (app installed AND signed in once)
//   App logins → sign-ins from the app (user-agent "CloseFlowStaff…")
// Backend: GET /platform/app-metrics (src/modules/platform-app-metrics).
import { useEffect, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { appMetricsApi } from '../lib/endpoints';

const card = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 18, marginBottom: 18, boxShadow: '0 1px 2px rgba(16,24,40,0.04)' };
const th = { textAlign: 'left', padding: '8px 10px', fontSize: 12, color: '#64748b', borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' };
const td = { padding: '8px 10px', fontSize: 13, borderBottom: '1px solid #f1f5f9', whiteSpace: 'nowrap' };
const kpi = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 18px', minWidth: 150, boxShadow: '0 1px 2px rgba(16,24,40,0.04)' };

const fmtDate = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
};
const fmtDay = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

function Kpi({ label, value, sub, color }) {
  return (
    <div style={kpi}>
      <div style={{ fontSize: 12, color: '#64748b' }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: color || '#0f172a' }}>{value}</div>
      {sub != null && <div style={{ fontSize: 12, color: '#94a3b8' }}>{sub}</div>}
    </div>
  );
}

export default function AppMetrics() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    appMetricsApi.get()
      .then((r) => { setData(r.data || r); setErr(null); })
      .catch((e) => setErr(e.message || 'Failed to load'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  if (loading && !data) return <div style={{ padding: 24 }}>Loading app metrics…</div>;
  if (err) return <div style={{ padding: 24, color: '#b91c1c' }}>Error: {err}</div>;

  const t = data?.totals || {};
  const tenants = data?.tenants || [];
  const bySurface = data?.by_surface || [];

  // Daily app logins across all tenants, merged by day for the trend chart.
  const dailyMap = {};
  for (const ten of tenants) {
    for (const d of ten.daily || []) {
      dailyMap[d.day] = (dailyMap[d.day] || 0) + d.logins;
    }
  }
  const daily = Object.entries(dailyMap).sort(([a], [b]) => a.localeCompare(b))
    .map(([day, logins]) => ({ day, logins }));

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22 }}>Android app adoption</h1>
          <div style={{ color: '#64748b', fontSize: 13 }}>
            CloseFlow (staff) — downloads, installs and app sign-ins across {t.tenants ?? 0} active institutes
          </div>
        </div>
        <button onClick={load} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>
          ↻ Refresh
        </button>
      </div>

      {/* Funnel */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
        <Kpi label="Downloads (taps)" value={t.downloads ?? 0} color="#15803d" />
        <Kpi label="Installed & signed in" value={t.installed_devices ?? 0}
          sub={`${t.installed_users ?? 0} staff`} color="#2563eb" />
        <Kpi label="App logins" value={t.app_logins ?? 0}
          sub={`${t.app_login_users ?? 0} unique staff`} color="#7c3aed" />
      </div>

      {/* Where downloads come from */}
      {bySurface.length > 0 && (
        <div style={card}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Download taps by surface</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {bySurface.map((s) => (
              <span key={s.surface} style={{ fontSize: 13, background: '#f1f5f9', borderRadius: 16, padding: '4px 12px' }}>
                {s.surface}: <strong>{s.n}</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Daily app logins */}
      {daily.length > 0 && (
        <div style={card}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>App logins — last 14 days</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" tickFormatter={fmtDay} fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip labelFormatter={fmtDay} />
              <Legend />
              <Bar dataKey="logins" name="App logins" fill="#7c3aed" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Per-tenant funnel */}
      <div style={card}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>By institute</div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead>
              <tr>
                <th style={th}>Institute</th>
                <th style={th}>Downloads</th>
                <th style={th}>Installed</th>
                <th style={th}>Staff on app</th>
                <th style={th}>App logins</th>
                <th style={th}>Last login</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((ten) => (
                <tr key={ten.tenant_id}>
                  <td style={td}>
                    <div style={{ fontWeight: 600 }}>{ten.name}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>{ten.slug}</div>
                    {ten.error && <div style={{ fontSize: 11, color: '#b91c1c' }}>⚠ {ten.error}</div>}
                  </td>
                  <td style={td}>{ten.downloads}</td>
                  <td style={td}>{ten.installed?.devices ?? 0}</td>
                  <td style={td}>{ten.installed?.users ?? 0}</td>
                  <td style={td}>{ten.logins?.total ?? 0}</td>
                  <td style={td}>{fmtDate(ten.logins?.last_login)}</td>
                </tr>
              ))}
              {tenants.length === 0 && (
                <tr><td style={td} colSpan={6}>No active institutes.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Per-tenant device roster */}
      {tenants.some((x) => (x.roster || []).length > 0) && (
        <div style={card}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Who has the app</div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr>
                  <th style={th}>Institute</th>
                  <th style={th}>Name</th>
                  <th style={th}>Phone</th>
                  <th style={th}>Role</th>
                  <th style={th}>Device</th>
                  <th style={th}>OS</th>
                  <th style={th}>App ver.</th>
                  <th style={th}>Notif.</th>
                  <th style={th}>Installed</th>
                  <th style={th}>Last seen</th>
                </tr>
              </thead>
              <tbody>
                {tenants.flatMap((ten) =>
                  (ten.roster || []).map((u, i) => (
                    <tr key={`${ten.tenant_id}-${i}`}>
                      <td style={td}>{ten.slug}</td>
                      <td style={td}>{u.name}</td>
                      <td style={td}>{u.phone || '—'}</td>
                      <td style={td}>{(u.role || '').replace(/_/g, ' ')}</td>
                      <td style={td}>
                        {u.device_name || u.model || '—'}
                        {u.physical === false && (
                          <span title="Emulator / not a physical device"
                                style={{ marginLeft: 6, fontSize: 10, fontWeight: 700, color: '#b45309',
                                         background: '#fef3c7', borderRadius: 4, padding: '1px 5px' }}>
                            EMULATOR
                          </span>
                        )}
                      </td>
                      <td style={td}>{u.os || '—'}</td>
                      <td style={td}>{u.app_version ? `${u.app_version}${u.app_build ? ` (${u.app_build})` : ''}` : '—'}</td>
                      <td style={td}>
                        {u.notifications_granted == null
                          ? '—'
                          : u.notifications_granted
                            ? <span style={{ color: '#15803d', fontWeight: 600 }}>On</span>
                            : <span style={{ color: '#b91c1c', fontWeight: 600 }}>Off</span>}
                      </td>
                      <td style={td}>{fmtDate(u.installed_at)}</td>
                      <td style={td}>{fmtDate(u.last_seen_at)}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
