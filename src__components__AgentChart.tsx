import { useMemo } from 'react'
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ReferenceLine, Legend,
} from 'recharts'

interface DataPoint {
  agent_id: string
  entropy_score: number
  created_at: string
}

interface Props {
  data: DataPoint[]
  height?: number
}

const PALETTE = ['#22d3a5', '#818cf8', '#f59e0b', '#f97316', '#ec4899', '#06b6d4']

const TT = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'rgba(8,12,24,0.97)', border: '1px solid rgba(255,255,255,0.09)',
      borderRadius: 7, padding: '9px 13px', fontSize: 11,
      fontFamily: "'DM Mono',monospace", boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
    }}>
      <div style={{ color: 'rgba(255,255,255,0.4)', marginBottom: 5 }}>
        {new Date(label).toLocaleTimeString()}
      </div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 2 }}>
          <span style={{ color: p.color }}>{p.name}:</span>
          <span style={{ color: '#fff', fontWeight: 600 }}>{Number(p.value).toFixed(3)}</span>
        </div>
      ))}
    </div>
  )
}

export function AgentChart({ data, height = 220 }: Props) {
  const { chartData, agents } = useMemo(() => {
    const agents = [...new Set(data.map(d => d.agent_id))].slice(0, 6)
    const byTime = new Map<number, Record<string, number>>()
    for (const row of data) {
      const t = new Date(row.created_at).getTime()
      if (!byTime.has(t)) byTime.set(t, { time: t })
      byTime.get(t)![row.agent_id] = row.entropy_score
    }
    const chartData = Array.from(byTime.values()).sort((a, b) => a.time - b.time).slice(-80)
    return { chartData, agents }
  }, [data])

  if (chartData.length === 0) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.15)', fontFamily: "'DM Mono',monospace", fontSize: 12 }}>
        No data yet — send your first entropy calculation
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
        <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.03)" />
        <XAxis
          dataKey="time" type="number" domain={['auto', 'auto']} scale="time"
          tickFormatter={v => new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 9, fontFamily: "'DM Mono',monospace" }}
          axisLine={false} tickLine={false}
        />
        <YAxis
          domain={[0, 1]} ticks={[0, 0.4, 0.65, 0.85, 1]}
          tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 9, fontFamily: "'DM Mono',monospace" }}
          axisLine={false} tickLine={false}
        />
        <Tooltip content={<TT />} />
        <Legend iconType="circle" iconSize={5}
          wrapperStyle={{ fontSize: 10, fontFamily: "'DM Mono',monospace", paddingTop: 6, color: 'rgba(255,255,255,0.5)' }} />
        <ReferenceLine y={0.85} stroke="#ef4444" strokeDasharray="3 3" strokeOpacity={0.55}
          label={{ value: 'CRITICAL', fill: '#ef4444', fontSize: 8, fontFamily: "'DM Mono',monospace" }} />
        <ReferenceLine y={0.65} stroke="#f97316" strokeDasharray="3 3" strokeOpacity={0.4} />
        {agents.map((id, i) => (
          <Line key={id} type="monotone" dataKey={id}
            name={id.length > 18 ? id.slice(0, 16) + '…' : id}
            stroke={PALETTE[i % PALETTE.length]} strokeWidth={1.5}
            dot={false} activeDot={{ r: 3 }} connectNulls
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
