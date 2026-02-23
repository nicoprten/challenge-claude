import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from 'recharts'
import type { FunnelData } from '../data/mockData'

interface Props {
  data: FunnelData[]
}

const BAR_COLOR = '#6366f1'
const DROP_COLOR = '#ef4444'

function getBarColor(dropOffPct: number): string {
  if (dropOffPct >= 25) return DROP_COLOR
  if (dropOffPct >= 15) return '#f97316'
  return BAR_COLOR
}

interface TooltipPayloadItem {
  payload: FunnelData
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
}) {
  if (!active || !payload?.length) return null
  const d = payload[0]!.payload
  return (
    <div className="tooltip-box">
      <p className="tooltip-title">{d.label}</p>
      <p>Users reached: <strong>{d.users.toLocaleString()}</strong></p>
      <p>Drop-off: <strong>{d.dropOff.toLocaleString()}</strong> ({d.dropOffPct.toFixed(1)}%)</p>
    </div>
  )
}

export function FunnelChart({ data }: Props) {
  const maxVal = data[0]?.users ?? 1

  return (
    <div className="card">
      <h2 className="card-title">Checkout Funnel</h2>
      <ResponsiveContainer width="100%" height={360}>
        <BarChart
          data={data}
          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
          layout="vertical"
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#2a2a3a" />
          <XAxis
            type="number"
            domain={[0, maxVal]}
            tickFormatter={(v: number) => v.toLocaleString()}
            tick={{ fill: '#9ca3af', fontSize: 12 }}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={140}
            tick={{ fill: '#e5e7eb', fontSize: 13 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="users" radius={[0, 6, 6, 0]}>
            {data.map((entry) => (
              <Cell key={entry.step} fill={getBarColor(entry.dropOffPct)} />
            ))}
            <LabelList
              dataKey="users"
              position="right"
              formatter={(v: number) => v.toLocaleString()}
              style={{ fill: '#9ca3af', fontSize: 12 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Drop-off badges */}
      <div className="drop-off-list">
        {data.map((d) => (
          <div key={d.step} className="drop-off-item">
            <span className="step-label">{d.label}</span>
            <span
              className="drop-badge"
              style={{ background: d.dropOffPct >= 25 ? '#7f1d1d' : d.dropOffPct >= 15 ? '#7c2d12' : '#1e1b4b' }}
            >
              −{d.dropOffPct.toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
