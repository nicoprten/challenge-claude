import type { Country, Device } from '../data/mockData'

export interface FilterState {
  country: Country | 'ALL'
  device: Device | 'ALL'
  dateFrom: string
  dateTo: string
}

interface Props {
  filters: FilterState
  onChange: (f: FilterState) => void
}

const COUNTRIES = [
  { value: 'ALL', label: 'All Countries' },
  { value: 'CO', label: '🇨🇴 Colombia' },
  { value: 'PE', label: '🇵🇪 Peru' },
  { value: 'CL', label: '🇨🇱 Chile' },
]

const DEVICES = [
  { value: 'ALL', label: 'All Devices' },
  { value: 'mobile', label: '📱 Mobile' },
  { value: 'desktop', label: '🖥 Desktop' },
  { value: 'tablet', label: '📟 Tablet' },
]

export function Filters({ filters, onChange }: Props) {
  function set<K extends keyof FilterState>(key: K, value: FilterState[K]) {
    onChange({ ...filters, [key]: value })
  }

  return (
    <div className="filters">
      <div className="filter-group">
        <label>Country</label>
        <select
          value={filters.country}
          onChange={(e) => set('country', e.target.value as FilterState['country'])}
        >
          {COUNTRIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label>Device</label>
        <select
          value={filters.device}
          onChange={(e) => set('device', e.target.value as FilterState['device'])}
        >
          {DEVICES.map((d) => (
            <option key={d.value} value={d.value}>{d.label}</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label>From</label>
        <input
          type="date"
          value={filters.dateFrom}
          min="2024-12-01"
          max={filters.dateTo}
          onChange={(e) => set('dateFrom', e.target.value)}
        />
      </div>

      <div className="filter-group">
        <label>To</label>
        <input
          type="date"
          value={filters.dateTo}
          min={filters.dateFrom}
          max="2024-12-30"
          onChange={(e) => set('dateTo', e.target.value)}
        />
      </div>
    </div>
  )
}
