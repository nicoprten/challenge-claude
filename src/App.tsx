import { useMemo, useState } from 'react'
import { SESSIONS, computeFunnel } from './data/mockData'
import { FunnelChart } from './components/FunnelChart'
import { Filters, type FilterState } from './components/Filters'
import { StatCards } from './components/StatCards'

const DEFAULT_FILTERS: FilterState = {
  country: 'ALL',
  device: 'ALL',
  dateFrom: '2024-12-01',
  dateTo: '2024-12-30',
}

export default function App() {
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)

  const filtered = useMemo(() => {
    return SESSIONS.filter((s) => {
      if (filters.country !== 'ALL' && s.country !== filters.country) return false
      if (filters.device !== 'ALL' && s.device !== filters.device) return false
      if (s.date < filters.dateFrom || s.date > filters.dateTo) return false
      return true
    })
  }, [filters])

  const funnelData = useMemo(() => computeFunnel(filtered), [filtered])

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div>
            <h1 className="header-title">MercaMix</h1>
            <p className="header-sub">Checkout Friction Dashboard</p>
          </div>
          <span className="header-badge">Live Demo</span>
        </div>
      </header>

      <main className="main">
        <Filters filters={filters} onChange={setFilters} />
        <StatCards data={funnelData} totalSessions={filtered.length} />
        <FunnelChart data={funnelData} />
      </main>
    </div>
  )
}
