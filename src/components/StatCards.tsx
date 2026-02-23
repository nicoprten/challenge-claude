import type { FunnelData } from '../data/mockData'

interface Props {
  data: FunnelData[]
  totalSessions: number
}

export function StatCards({ data, totalSessions }: Props) {
  const first = data[0]
  const last = data[data.length - 1]
  const conversionRate = first && last && first.users > 0
    ? ((last.users / first.users) * 100).toFixed(1)
    : '0'

  const biggestDrop = data.reduce((max, d) => d.dropOffPct > max.dropOffPct ? d : max, data[0]!)

  return (
    <div className="stat-cards">
      <div className="stat-card">
        <span className="stat-label">Total Sessions</span>
        <span className="stat-value">{totalSessions.toLocaleString()}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Conversion Rate</span>
        <span className="stat-value stat-green">{conversionRate}%</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Biggest Drop-off</span>
        <span className="stat-value stat-red">{biggestDrop.label}</span>
        <span className="stat-sub">−{biggestDrop.dropOffPct.toFixed(1)}%</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Completed</span>
        <span className="stat-value">{last?.users.toLocaleString() ?? '0'}</span>
      </div>
    </div>
  )
}
