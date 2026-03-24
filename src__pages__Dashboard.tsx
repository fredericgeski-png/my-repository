import { useState, useCallback, CSSProperties } from 'react'
import { useQuery, useMutation, useQueryClient, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { EntropyGauge } from '../components/EntropyGauge'
import { AgentChart } from '../components/AgentChart'

const API = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api/v1'
const POLL = 3000

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 1000 } } })

async function apiFetch<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  })
  if (!res.ok) throw new Error(`${res.status}: ${await res.text().catch(() => res.statusText)}`)
  return res.json() as Promise<T>
}

type Risk = 'low' | 'medium' | 'high' | 'critical'
interface Stats {
  activeSessions: number
  avgEntropy: number
  recentEvents: { event_type: string; count: string }[]
  entropyHistory: { agent_id: string; entropy_score: number; loop_penalty: number; drift: number; shannon: number; created_at: string }[]
}
interface TRow { id: string; agent_id: string; event_type: string; data: Record<string, unknown>; created_at: string }

const EV_COLOR: Record<string, string> = {
  entropy_calculated: '#22d3a5',
  entropy_critical_alert: '#ef4444',
  kill_switch_activated: '#f97316',
  kill_switch_reset: '#818cf8',
  agent_finish: '#818cf8',
  crew_kickoff: '#06b6d4',
  llm_start: '#94a3b8',
  agent_action: '#f59e0b',
}
const RISK_C: Record<Risk, string> = { low: '#22d3a5', medium: '#f59e0b', high: '#f97316', critical: '#ef4444' }

function risk(s: number): Risk {
  return s >= 0.85 ? 'critical' : s >= 0.65 ? 'high' : s >= 0.4 ? 'medium' : 'low'
}
function wastePrevented(kills: number, avg: number) {
  return (kills * 0.08 + avg * 0.04).toFixed(2)
}

function Toast({ msg, ok, onClose }: { msg: string; ok: boolean; onClose: () => void }) {
  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', alignItems: 'center', gap: 12,
      background: ok ? '#0a1f1a' : '#1f0a0a', border: `1px solid ${ok ? '#22d3a5' : '#ef4444'}`,
      color: ok ? '#22d3a5' : '#ef4444', padding: '11px 18px', borderRadius: 8,
      fontFamily: "'DM Mono',monospace", fontSize: 12, maxWidth: 380, boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
      animation: 'fadeUp 0.2s ease' }}>
      <span style={{ flex: 1 }}>{msg}</span>
      <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>
    </div>
  )
}

function StatCard({ label, val, sub, color, loading }: { label: string; val: string; sub: string; color: string; loading: boolean }) {
  return (
    <div style={{ padding: '22px 26px', borderRight: '1px solid rgba(255,255,255,0.04)', background: 'rgba(255,255,255,0.012)' }}>
      <div style={{ fontSize: 30, fontWeight: 700, color: loading ? '#1e2a3a' : color, letterSpacing: '-0.03em', marginBottom: 4, transition: 'color 0.3s' }}>
        {loading ? '—' : val}
      </div>
      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{label}</div>
      <div style={{ fontSize: 10, color, marginTop: 3, fontWeight: 600 }}>{sub}</div>
    </div>
  )
}

function Inner() {
  const queryClient = useQueryClient()
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)
  const [confirm, setConfirm] = useState(false)

  const notify = useCallback((msg: string, ok = true) => {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 5000)
  }, [])

  const { data: stats, isLoading: sL } = useQuery<Stats>({
    queryKey: ['stats'], queryFn: () => apiFetch('/telemetry/stats'), refetchInterval: POLL,
  })
  const { data: telem, isLoading: tL } = useQuery<{ data: TRow[]; pagination: { total: number } }>({
    queryKey: ['telem'], queryFn: () => apiFetch('/telemetry?limit=40'), refetchInterval: POLL,
  })
  const { data: ks } = useQuery<{ killActive: boolean }>({
    queryKey: ['ks'], queryFn: () => apiFetch('/kill-switch/check'), refetchInterval: 5000,
  })

  const killMut = useMutation({
    mutationFn: () => apiFetch('/kill-switch/activate', {
      method: 'POST',
      body: JSON.stringify({ triggeredBy: 'dashboard', reason: 'Manual — dashboard KILL ALL', scope: 'global' }),
    }),
    onSuccess: () => {
      notify('🔴 Kill switch activated — all agents terminated')
      queryClient.invalidateQueries({ queryKey: ['ks'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      setConfirm(false)
    },
    onError: (e: Error) => notify(`Kill switch failed: ${e.message}`, false),
  })

  const resetMut = useMutation({
    mutationFn: () => apiFetch('/kill-switch/reset', { method: 'POST', body: '{}' }),
    onSuccess: () => { notify('Kill switch reset ✓'); queryClient.invalidateQueries({ queryKey: ['ks'] }) },
    onError: (e: Error) => notify(`Reset failed: ${e.message}`, false),
  })

  const avg = stats?.avgEntropy ?? 0
  const rl = risk(avg)
  const killCount = parseInt(stats?.recentEvents?.find(e => e.event_type === 'kill_switch_activated')?.count ?? '0')
  const totalEvents = stats?.recentEvents?.reduce((a, e) => a + parseInt(e.count), 0) ?? 0
  const latest = stats?.entropyHistory?.[0]

  return (
    <div style={{ minHeight: '100vh', background: '#080c18', color: '#e2e8f0', fontFamily: "'DM Mono','Courier New',monospace" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500;600;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        button{font-family:inherit;cursor:pointer}
        button:disabled{opacity:.45;cursor:not-allowed}
        @keyframes fadeUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
        .feed-row:hover{background:rgba(255,255,255,0.018)!important}
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:rgba(255,255,255,.1);border-radius:2px}
        @media(max-width:860px){
          .main-grid{grid-template-columns:1fr!important}
          .stats-row{grid-template-columns:repeat(2,1fr)!important}
          .feed-cols{grid-template-columns:80px 1fr 1fr!important}
          .feed-data{display:none!important}
        }
      `}</style>

      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '18px 28px', borderBottom: '1px solid rgba(255,255,255,0.055)',
        background: 'rgba(8,12,24,0.96)', position: 'sticky', top: 0, zIndex: 100, backdropFilter: 'blur(16px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <circle cx="13" cy="13" r="11" stroke="#22d3a5" strokeWidth="1.2" strokeDasharray="3 2" />
            <circle cx="13" cy="13" r="5.5" fill="rgba(34,211,165,0.12)" stroke="#22d3a5" strokeWidth="1.2" />
            <circle cx="13" cy="13" r="2.2" fill="#22d3a5" />
          </svg>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.02em' }}>Kinetic Integrity Monitor</div>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.28)', letterSpacing: '0.06em', marginTop: 1 }}>AI SAFETY · OBSERVABILITY · SELF-HOSTED</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{ fontSize: 9, padding: '4px 10px', borderRadius: 20, letterSpacing: '0.06em',
            background: ks?.killActive ? 'rgba(239,68,68,0.1)' : 'rgba(34,211,165,0.08)',
            border: `1px solid ${ks?.killActive ? '#ef4444' : '#22d3a5'}`,
            color: ks?.killActive ? '#ef4444' : '#22d3a5',
            animation: ks?.killActive ? 'pulse 1.4s infinite' : 'none' }}>
            {ks?.killActive ? '⬛ KILL ACTIVE' : '● LIVE'}
          </div>
          <div style={{ fontSize: 9, padding: '4px 10px', borderRadius: 20, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.35)' }}>v0.4.0</div>
          <button
            onClick={() => { window.location.href = 'https://fredericgeski.selar.com/727l48e1z1' }}
            style={{ fontSize: 10, padding: '6px 14px', borderRadius: 20, fontWeight: 700, letterSpacing: '0.05em',
              background: 'linear-gradient(135deg, #f59e0b, #f97316)',
              border: 'none', color: '#000', cursor: 'pointer',
              boxShadow: '0 0 16px rgba(245,158,11,0.35)',
              transition: 'all .15s', whiteSpace: 'nowrap' }}
            onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 0 28px rgba(245,158,11,0.55)')}
            onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 0 16px rgba(245,158,11,0.35)')}
          >
            ⚡ Upgrade to Pro
          </button>
        </div>
      </header>

      {/* Stat cards */}
      <div className="stats-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 0, borderBottom: '1px solid rgba(255,255,255,0.055)' }}>
        <StatCard label="Active Sessions" val={String(stats?.activeSessions ?? 0)} sub="agents connected" color="#818cf8" loading={sL} />
        <StatCard label="Avg Entropy (1h)" val={(avg * 100).toFixed(1) + '%'} sub={rl.toUpperCase()} color={RISK_C[rl]} loading={sL} />
        <StatCard label="Waste Prevented" val={`$${wastePrevented(killCount, avg)}`} sub="estimated LLM cost saved" color="#f59e0b" loading={sL} />
        <StatCard label="Events (1h)" val={String(totalEvents)} sub="telemetry events" color="#06b6d4" loading={sL} />
      </div>

      {/* Main grid */}
      <div className="main-grid" style={{ display: 'grid', gridTemplateColumns: '290px 1fr', gap: 0 }}>

        {/* Left — gauge panel */}
        <div style={{ borderRight: '1px solid rgba(255,255,255,0.055)' }}>
          <div style={ph}>Entropy Gauge</div>
          <div style={{ display: 'flex', justifyContent: 'center', padding: '18px 0 8px' }}>
            <EntropyGauge score={avg} riskLevel={rl} size={192} />
          </div>

          {/* Breakdown bars */}
          <div style={{ padding: '4px 20px 16px' }}>
            {(['shannon', 'loop_penalty', 'drift'] as const).map(key => {
              const v = latest ? (latest as any)[key] ?? 0 : 0
              const c = v > 0.7 ? '#ef4444' : v > 0.4 ? '#f59e0b' : '#22d3a5'
              return (
                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', width: 78, flexShrink: 0, textTransform: 'capitalize', letterSpacing: '0.04em' }}>
                    {key.replace('_', ' ')}
                  </span>
                  <div style={{ flex: 1, height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ width: `${v * 100}%`, height: '100%', background: c, borderRadius: 2, transition: 'width .6s ease' }} />
                  </div>
                  <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', width: 28, textAlign: 'right' }}>{(v * 100).toFixed(0)}%</span>
                </div>
              )
            })}
          </div>

          {/* Kill button */}
          <div style={{ padding: '14px 18px 18px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            {!confirm ? (
              <button
                onClick={() => setConfirm(true)}
                disabled={killMut.isPending}
                style={{ width: '100%', padding: '12px', borderRadius: 6, fontSize: 11, fontWeight: 700, letterSpacing: '0.07em',
                  border: `1px solid ${ks?.killActive ? '#ef4444' : 'rgba(239,68,68,0.45)'}`,
                  background: ks?.killActive ? 'rgba(239,68,68,0.15)' : 'rgba(239,68,68,0.06)',
                  color: '#ef4444',
                  boxShadow: ks?.killActive ? '0 0 20px rgba(239,68,68,0.15)' : 'none',
                  transition: 'all .15s' }}>
                {ks?.killActive ? '⬛ KILL ACTIVE' : '⬛ KILL ALL AGENTS'}
              </button>
            ) : (
              <div style={{ padding: 12, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 6 }}>
                <div style={{ color: 'rgba(239,68,68,0.9)', fontSize: 11, textAlign: 'center', marginBottom: 10 }}>Terminate all agents?</div>
                <div style={{ display: 'flex', gap: 7 }}>
                  <button onClick={() => killMut.mutate()} disabled={killMut.isPending}
                    style={{ flex: 1, padding: '9px', background: '#ef4444', border: 'none', color: '#fff', borderRadius: 4, fontSize: 10, fontWeight: 700 }}>
                    {killMut.isPending ? 'Activating…' : 'CONFIRM KILL'}
                  </button>
                  <button onClick={() => setConfirm(false)}
                    style={{ padding: '9px 12px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.4)', borderRadius: 4, fontSize: 10 }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
            {ks?.killActive && (
              <button onClick={() => resetMut.mutate()} disabled={resetMut.isPending}
                style={{ width: '100%', marginTop: 8, padding: '8px', background: 'none', border: '1px solid rgba(255,255,255,0.09)', color: 'rgba(255,255,255,0.35)', borderRadius: 4, fontSize: 10 }}>
                ↺ Reset Kill Switch
              </button>
            )}
          </div>
        </div>

        {/* Right — chart + events */}
        <div>
          <div style={ph}>
            Entropy History
            <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0, color: 'rgba(255,255,255,0.22)', fontSize: 10 }}>
              {' '}· per agent · last 80 samples
            </span>
          </div>
          <div style={{ padding: '10px 18px 14px' }}>
            {sL ? (
              <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.15)', fontSize: 11 }}>
                Loading chart…
              </div>
            ) : (
              <AgentChart data={stats?.entropyHistory ?? []} height={220} />
            )}
          </div>

          {/* Event type chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, padding: '10px 18px 14px', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
            {stats?.recentEvents?.slice(0, 8).map(ev => (
              <div key={ev.event_type} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 9px', background: 'rgba(255,255,255,0.035)', borderRadius: 20, fontSize: 9 }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: EV_COLOR[ev.event_type] ?? '#555', flexShrink: 0 }} />
                <span style={{ color: 'rgba(255,255,255,0.45)' }}>{ev.event_type.replace(/_/g, ' ')}</span>
                <span style={{ color: '#fff', fontWeight: 700 }}>{ev.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Telemetry feed */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.055)' }}>
        <div style={ph}>
          Live Telemetry
          <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0, color: 'rgba(255,255,255,0.22)', fontSize: 10 }}>
            {' '}· {tL ? '…' : `${telem?.pagination?.total ?? 0} total`} · polling every {POLL / 1000}s
          </span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <div className="feed-cols" style={{ display: 'grid', gridTemplateColumns: '88px 1fr 1.4fr 2fr', gap: 0, padding: '8px 20px', fontSize: 9, color: 'rgba(255,255,255,0.2)', letterSpacing: '0.1em', borderBottom: '1px solid rgba(255,255,255,0.04)', textTransform: 'uppercase' }}>
            <span>Time</span><span>Agent</span><span>Event</span><span className="feed-data">Data</span>
          </div>
          {tL ? (
            <div style={{ padding: '28px 20px', color: 'rgba(255,255,255,0.2)', fontSize: 11, textAlign: 'center' }}>Fetching events…</div>
          ) : (
            (telem?.data ?? []).map(row => (
              <div key={row.id} className="feed-row feed-cols"
                style={{ display: 'grid', gridTemplateColumns: '88px 1fr 1.4fr 2fr', gap: 0, padding: '8px 20px', borderBottom: '1px solid rgba(255,255,255,0.02)', fontSize: 10, transition: 'background .1s', cursor: 'default', alignItems: 'center' }}>
                <span style={{ color: 'rgba(255,255,255,0.25)' }}>{new Date(row.created_at).toLocaleTimeString()}</span>
                <span style={{ color: '#818cf8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 8 }}>{row.agent_id ?? '—'}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: EV_COLOR[row.event_type] ?? '#aaa', paddingRight: 8 }}>
                  <span style={{ width: 5, height: 5, borderRadius: '50%', background: EV_COLOR[row.event_type] ?? '#555', flexShrink: 0 }} />
                  {row.event_type}
                </span>
                <span className="feed-data" style={{ color: 'rgba(255,255,255,0.3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 9 }}>
                  {JSON.stringify(row.data).slice(0, 90)}
                </span>
              </div>
            ))
          )}
          {!tL && (telem?.data?.length ?? 0) === 0 && (
            <div style={{ padding: '32px 20px', color: 'rgba(255,255,255,0.15)', fontSize: 11, textAlign: 'center' }}>
              No events yet — integrate an SDK to start streaming telemetry
            </div>
          )}
        </div>
      </div>

      {/* Pricing Section */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.055)', padding: '56px 28px 64px', background: 'linear-gradient(180deg, #080c18 0%, #0b1020 100%)' }}>
        <div style={{ textAlign: 'center', marginBottom: 44 }}>
          <div style={{ fontSize: 10, color: '#f59e0b', letterSpacing: '0.18em', textTransform: 'uppercase', fontWeight: 700, marginBottom: 12 }}>
            Simple Pricing
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', color: '#f1f5f9' }}>
            Kinetic Pricing
          </h2>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', marginTop: 10 }}>
            Start free. Scale when you're ready.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, maxWidth: 680, margin: '0 auto' }}>

          {/* Free Plan */}
          <div style={{ border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '28px 26px',
            background: 'rgba(255,255,255,0.025)' }}>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>Free</div>
            <div style={{ fontSize: 32, fontWeight: 700, color: '#f1f5f9', letterSpacing: '-0.03em', marginBottom: 4 }}>$0</div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginBottom: 24 }}>per month, forever</div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
              {['5 agents', 'Basic dashboard', 'Email support', 'Community access'].map(f => (
                <li key={f} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                  <span style={{ color: '#22d3a5', fontSize: 14, lineHeight: 1 }}>✓</span> {f}
                </li>
              ))}
            </ul>
            <div style={{ padding: '10px 0', borderRadius: 7, textAlign: 'center', fontSize: 11, fontWeight: 600,
              border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.35)' }}>
              Current Plan
            </div>
          </div>

          {/* Pro Plan */}
          <div style={{ border: '1px solid rgba(245,158,11,0.45)', borderRadius: 12, padding: '28px 26px',
            background: 'linear-gradient(145deg, rgba(245,158,11,0.06) 0%, rgba(249,115,22,0.04) 100%)',
            position: 'relative', boxShadow: '0 0 40px rgba(245,158,11,0.08)' }}>
            {/* Popular badge */}
            <div style={{ position: 'absolute', top: -11, left: '50%', transform: 'translateX(-50%)',
              background: 'linear-gradient(135deg, #f59e0b, #f97316)', borderRadius: 20,
              padding: '3px 12px', fontSize: 9, fontWeight: 700, color: '#000', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
              MOST POPULAR
            </div>
            <div style={{ fontSize: 10, color: '#f59e0b', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>Pro</div>
            <div style={{ fontSize: 32, fontWeight: 700, color: '#f1f5f9', letterSpacing: '-0.03em', marginBottom: 4 }}>$299</div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginBottom: 24 }}>per month</div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
              {[
                'Unlimited agents',
                'Advanced analytics',
                'Priority support',
                'Webhook integrations',
                'Custom entropy rules',
                'SSO & team access',
              ].map(f => (
                <li key={f} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>
                  <span style={{ color: '#f59e0b', fontSize: 14, lineHeight: 1 }}>✓</span> {f}
                </li>
              ))}
            </ul>
            <button
              onClick={() => { window.location.href = 'https://fredericgeski.selar.com/727l48e1z1' }}
              style={{ width: '100%', padding: '12px 0', borderRadius: 7, fontSize: 12, fontWeight: 700,
                letterSpacing: '0.05em', border: 'none', cursor: 'pointer',
                background: 'linear-gradient(135deg, #f59e0b, #f97316)', color: '#000',
                boxShadow: '0 4px 20px rgba(245,158,11,0.3)', transition: 'all .15s' }}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 6px 28px rgba(245,158,11,0.5)')}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 4px 20px rgba(245,158,11,0.3)')}
            >
              ⚡ Upgrade to Pro
            </button>
          </div>

        </div>

        <p style={{ textAlign: 'center', fontSize: 10, color: 'rgba(255,255,255,0.2)', marginTop: 28 }}>
          All plans include self-hosted deployment · No data leaves your server · Cancel anytime
        </p>
      </div>

      {toast && <Toast msg={toast.msg} ok={toast.ok} onClose={() => setToast(null)} />}
    </div>
  )
}

const ph: CSSProperties = {
  padding: '14px 18px 10px', fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.4)',
  textTransform: 'uppercase', letterSpacing: '0.1em', borderBottom: '1px solid rgba(255,255,255,0.04)',
}

export default function Dashboard() {
  return <QueryClientProvider client={qc}><Inner /></QueryClientProvider>
}
