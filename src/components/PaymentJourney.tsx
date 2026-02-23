import { useMemo, useState } from 'react'
import { SESSIONS } from '../data/mockData'
import {
  computeMethodStats,
  computeSwitchMatrix,
  METHOD_ICONS,
  METHOD_LABELS,
} from '../data/paymentData'
import type { MethodStats } from '../data/paymentData'

// ── Completion rate color ─────────────────────────────────────────────────────
function rateColor(rate: number) {
  if (rate >= 55) return '#30d158'
  if (rate >= 35) return '#ff9f0a'
  return '#ff453a'
}

// ── Method card ───────────────────────────────────────────────────────────────
function MethodCard({ s, selected, onClick }: {
  s: MethodStats
  selected: boolean
  onClick: () => void
}) {
  const color = rateColor(s.completionRate)
  return (
    <button
      className={`pm-card ${selected ? 'pm-card--selected' : ''}`}
      onClick={onClick}
    >
      <div className="pm-card-top">
        <span className="pm-card-icon">{s.icon}</span>
        <div className="pm-card-info">
          <span className="pm-card-label">{s.label}</span>
          <span className="pm-card-selections">{s.selections.toLocaleString()} selections</span>
        </div>
      </div>
      <div className="pm-card-rate-row">
        <div className="pm-card-bar-track">
          <div className="pm-card-bar-fill" style={{ width: `${s.completionRate}%`, background: color }} />
        </div>
        <span className="pm-card-rate" style={{ color }}>{s.completionRate.toFixed(1)}%</span>
      </div>
      <span className="pm-card-sublabel">completion rate</span>
    </button>
  )
}

// ── Detail panel for selected method ─────────────────────────────────────────
function MethodDetail({ s }: { s: MethodStats }) {
  const color3DS   = rateColor(s.completion3DS)
  const colorNo3DS = rateColor(s.completionNo3DS)

  return (
    <div className="pm-detail">
      <div className="pm-detail-header">
        <span className="pm-detail-icon">{s.icon}</span>
        <div>
          <div className="pm-detail-title">{s.label}</div>
          <div className="pm-detail-sub">{s.selections.toLocaleString()} users selected this method</div>
        </div>
      </div>

      {/* Completion funnel mini */}
      <div className="pm-detail-section">
        <div className="pm-detail-section-title">Overall Performance</div>
        <div className="pm-stat-row">
          <span className="pm-stat-label">Selected</span>
          <span className="pm-stat-value">{s.selections.toLocaleString()}</span>
        </div>
        <div className="pm-stat-row">
          <span className="pm-stat-label">Completed</span>
          <span className="pm-stat-value" style={{ color: rateColor(s.completionRate) }}>
            {s.completions.toLocaleString()}
          </span>
        </div>
        <div className="pm-stat-row">
          <span className="pm-stat-label">Abandoned</span>
          <span className="pm-stat-value" style={{ color: '#ff453a' }}>
            {(s.selections - s.completions).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Auth breakdown */}
      <div className="pm-detail-section">
        <div className="pm-detail-section-title">Authentication Breakdown</div>

        <div className="pm-auth-row">
          <div className="pm-auth-label-row">
            <span className="pm-auth-badge pm-auth-badge--3ds">3DS Required</span>
            <span className="pm-auth-count">{s.with3DS.toLocaleString()} users · {s.rate3DS.toFixed(0)}% of selections</span>
          </div>
          <div className="pm-auth-bar-wrap">
            <div className="pm-card-bar-track">
              <div className="pm-card-bar-fill" style={{ width: `${s.completion3DS}%`, background: color3DS }} />
            </div>
            <span className="pm-auth-rate" style={{ color: color3DS }}>{s.completion3DS.toFixed(1)}%</span>
          </div>
          <span className="pm-auth-hint">completion when 3DS required</span>
        </div>

        <div className="pm-auth-row">
          <div className="pm-auth-label-row">
            <span className="pm-auth-badge pm-auth-badge--none">No Auth</span>
            <span className="pm-auth-count">{s.without3DS.toLocaleString()} users · {(100 - s.rate3DS).toFixed(0)}% of selections</span>
          </div>
          <div className="pm-auth-bar-wrap">
            <div className="pm-card-bar-track">
              <div className="pm-card-bar-fill" style={{ width: `${s.completionNo3DS}%`, background: colorNo3DS }} />
            </div>
            <span className="pm-auth-rate" style={{ color: colorNo3DS }}>{s.completionNo3DS.toFixed(1)}%</span>
          </div>
          <span className="pm-auth-hint">completion without auth</span>
        </div>
      </div>
    </div>
  )
}

// ── Switch matrix ─────────────────────────────────────────────────────────────
function SwitchMatrix() {
  const switches = useMemo(() => computeSwitchMatrix(SESSIONS), [])
  const methods = Object.keys(METHOD_LABELS)

  // max count for color scaling
  const maxCount = Math.max(...switches.map((s) => s.count), 1)

  function getCount(from: string, to: string) {
    return switches.find((s) => s.from === from && s.to === to)?.count ?? 0
  }

  return (
    <div className="card">
      <div className="switch-header">
        <div>
          <h2 className="card-title" style={{ margin: 0 }}>Payment Method Switching</h2>
          <p className="switch-sub">Users who tried one method then switched to another before completing or abandoning</p>
        </div>
        <div className="switch-total-badge">
          {switches.reduce((a, b) => a + b.count, 0).toLocaleString()} switches
        </div>
      </div>

      <div className="switch-matrix-wrap">
        <div className="switch-matrix" style={{ gridTemplateColumns: `120px repeat(${methods.length}, 1fr)` }}>
          {/* Top-left empty */}
          <div className="switch-corner">
            <span className="switch-axis-label switch-axis-from">FROM ↓</span>
            <span className="switch-axis-label switch-axis-to">TO →</span>
          </div>

          {/* Column headers */}
          {methods.map((m) => (
            <div key={m} className="switch-col-header">
              <span>{METHOD_ICONS[m]}</span>
              <span>{m}</span>
            </div>
          ))}

          {/* Rows */}
          {methods.map((from) => (
            <>
              <div key={`row-${from}`} className="switch-row-header">
                <span>{METHOD_ICONS[from]}</span>
                <span>{from}</span>
              </div>
              {methods.map((to) => {
                const count = getCount(from, to)
                const intensity = count / maxCount
                return (
                  <div
                    key={`${from}-${to}`}
                    className={`switch-cell ${from === to ? 'switch-cell--self' : ''}`}
                    style={
                      from !== to && count > 0
                        ? {
                            background: `rgba(10,132,255,${0.06 + intensity * 0.45})`,
                            borderColor: `rgba(10,132,255,${0.15 + intensity * 0.4})`,
                            color: intensity > 0.5 ? '#90caf9' : 'var(--muted2)',
                          }
                        : {}
                    }
                  >
                    {from === to ? '—' : count > 0 ? count.toLocaleString() : ''}
                  </div>
                )
              })}
            </>
          ))}
        </div>
      </div>

      {/* Top switches list */}
      <div className="switch-top-list">
        <div className="switch-top-title">Top switching patterns</div>
        {switches.slice(0, 5).map((s, i) => (
          <div key={i} className="switch-top-row">
            <span className="switch-top-rank">#{i + 1}</span>
            <span className="switch-top-flow">
              {METHOD_ICONS[s.from]} {s.from}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ margin: '0 6px', color: 'var(--muted)', flexShrink: 0 }}>
                <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
              </svg>
              {METHOD_ICONS[s.to]} {s.to}
            </span>
            <span className="switch-top-count">{s.count.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Main export ───────────────────────────────────────────────────────────────
export function PaymentJourney() {
  const stats = useMemo(() => computeMethodStats(SESSIONS), [])
  const [selected, setSelected] = useState<MethodStats>(stats[0]!)

  return (
    <div className="pj-layout">
      {/* Method grid + detail */}
      <div className="card">
        <div>
          <h2 className="card-title" style={{ margin: 0 }}>Method Performance</h2>
          <p className="heatmap-hint">Click a method to inspect auth breakdown</p>
        </div>

        <div className="pm-body">
          <div className="pm-grid">
            {stats.map((s) => (
              <MethodCard
                key={s.method}
                s={s}
                selected={selected.method === s.method}
                onClick={() => setSelected(s)}
              />
            ))}
          </div>
          <MethodDetail s={selected} />
        </div>
      </div>

      {/* Switch matrix */}
      <SwitchMatrix />
    </div>
  )
}
