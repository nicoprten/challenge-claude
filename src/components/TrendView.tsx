import { useMemo, useState, useCallback } from 'react'
import { SESSIONS, computeDailyMetrics } from '../data/mockData'
import type { DailyMetrics } from '../data/mockData'
import { detectAnomalies } from '../data/anomalyData'
import type { Anomaly } from '../data/anomalyData'

// ── Metric & Period definitions ───────────────────────────────────────────────

type MetricKey =
  | 'completion'
  | 'drop_payment_entry'
  | 'drop_authentication'
  | 'drop_payment_selection'
  | 'drop_shipping'

const METRICS: {
  key: MetricKey
  label: string
  color: string
  step?: string
  description: string
  goal: 'high' | 'low'
}[] = [
  {
    key: 'completion',
    label: 'Completion Rate',
    color: '#30d158',
    description: '% of all sessions that reached the final Success step. Measures end-to-end checkout health.',
    goal: 'high',
  },
  {
    key: 'drop_payment_entry',
    label: 'Payment Entry Drop',
    color: '#ff453a',
    step: 'payment_entry',
    description: '% of users who abandoned while filling in payment details (card number, expiry, CVV). Spikes often indicate form UX issues or validation errors.',
    goal: 'low',
  },
  {
    key: 'drop_authentication',
    label: 'Auth Drop',
    color: '#bf5af2',
    step: 'authentication',
    description: '% of users who dropped off during the 3DS / bank authentication step. High values can signal provider outages or excessive friction in the auth flow.',
    goal: 'low',
  },
  {
    key: 'drop_payment_selection',
    label: 'Payment Sel. Drop',
    color: '#ff9f0a',
    step: 'payment_selection',
    description: '% of users who left after seeing the payment method list without picking one. May indicate missing preferred methods or a confusing selection UI.',
    goal: 'low',
  },
  {
    key: 'drop_shipping',
    label: 'Shipping Drop',
    color: '#64b5f6',
    step: 'shipping',
    description: '% of users who abandoned at the shipping / address step. Often rises when shipping costs are revealed or address validation fails unexpectedly.',
    goal: 'low',
  },
]

type PeriodKey = 'w1' | 'w2' | 'w3' | 'w4'

const PERIODS: { key: PeriodKey; label: string; days: number[] }[] = [
  { key: 'w1', label: 'Dec 1–7',   days: [1,2,3,4,5,6,7]        },
  { key: 'w2', label: 'Dec 8–14',  days: [8,9,10,11,12,13,14]   },
  { key: 'w3', label: 'Dec 15–21', days: [15,16,17,18,19,20,21] },
  { key: 'w4', label: 'Dec 22–28', days: [22,23,24,25,26,27,28] },
]

function dateStr(day: number) {
  return `2024-12-${String(day).padStart(2, '0')}`
}

function getVal(d: DailyMetrics, key: MetricKey): number {
  if (key === 'completion') return d.completionRate
  const step = METRICS.find(m => m.key === key)?.step
  return step ? (d.stepDropRates[step] ?? 0) : 0
}

// ── SVG Line Chart ────────────────────────────────────────────────────────────

const VW = 680, VH = 200
const PAD = { top: 20, right: 16, bottom: 38, left: 46 }
const IW = VW - PAD.left - PAD.right
const IH = VH - PAD.top - PAD.bottom

function buildPath(pts: [number, number][]): string {
  return pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
}

interface ChartProps {
  dataA: DailyMetrics[]
  dataB?: DailyMetrics[]
  labelB?: string
  labels: string[]
  metric: MetricKey
  color: string
  anomalyDates: Set<string>
}

function TrendChart({ dataA, dataB, labelB, labels, metric, color, anomalyDates }: ChartProps) {
  const [hovered, setHovered] = useState<number | null>(null)

  const vA = dataA.map(d => getVal(d, metric))
  const vB = dataB?.map(d => getVal(d, metric))
  const all = [...vA, ...(vB ?? [])].filter(v => v > 0)
  const rawMin = all.length ? Math.min(...all) : 0
  const rawMax = all.length ? Math.max(...all) : 100
  const pad = Math.max((rawMax - rawMin) * 0.2, 3)
  const minV = Math.max(0, rawMin - pad)
  const maxV = Math.min(100, rawMax + pad)

  const n = vA.length
  const xAt = (i: number, total = n) => PAD.left + (total <= 1 ? IW / 2 : (i / (total - 1)) * IW)
  const yAt = (v: number) => PAD.top + (1 - (v - minV) / ((maxV - minV) || 1)) * IH

  const ptA: [number, number][] = vA.map((v, i) => [xAt(i), yAt(v)])
  const ptB: [number, number][] | undefined = vB?.map((v, i) => [xAt(i, vB.length), yAt(v)])
  const pathA = ptA.length > 1 ? buildPath(ptA) : ''
  const pathB = ptB && ptB.length > 1 ? buildPath(ptB) : ''
  const areaA = pathA
    ? `${pathA} L${ptA[ptA.length - 1]![0]},${PAD.top + IH} L${ptA[0]![0]},${PAD.top + IH} Z`
    : ''

  const yTicks: number[] = []
  for (let t = 0; t <= 100; t += 25) {
    if (t >= minV - 10 && t <= maxV + 10) yTicks.push(t)
  }

  const labelInterval = n <= 7 ? 1 : n <= 15 ? 3 : 7

  const onMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const relX = ((e.clientX - rect.left) / rect.width) * VW
    const frac = (relX - PAD.left) / IW
    setHovered(Math.max(0, Math.min(n - 1, Math.round(frac * (n - 1)))))
  }, [n])

  const h = hovered

  return (
    <svg
      viewBox={`0 0 ${VW} ${VH}`}
      style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
      onMouseMove={onMove}
      onMouseLeave={() => setHovered(null)}
    >
      <defs>
        <linearGradient id={`tg-${metric}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0.01" />
        </linearGradient>
        <clipPath id="tc">
          <rect x={PAD.left} y={PAD.top} width={IW} height={IH} />
        </clipPath>
      </defs>

      {/* Y grid */}
      {yTicks.map(t => (
        <g key={t}>
          <line x1={PAD.left} x2={VW - PAD.right} y1={yAt(t)} y2={yAt(t)}
            stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
          <text x={PAD.left - 6} y={yAt(t)} textAnchor="end" dominantBaseline="middle"
            fontSize="9.5" fill="#6e6e73">{t}%</text>
        </g>
      ))}

      {/* X labels */}
      {labels.map((lbl, i) => {
        if (i % labelInterval !== 0 && i !== n - 1) return null
        return (
          <text key={i} x={xAt(i)} y={VH - 10} textAnchor="middle" fontSize="9.5" fill="#6e6e73">
            {lbl}
          </text>
        )
      })}

      {/* Axis borders */}
      <line x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={PAD.top + IH}
        stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
      <line x1={PAD.left} x2={VW - PAD.right} y1={PAD.top + IH} y2={PAD.top + IH}
        stroke="rgba(255,255,255,0.07)" strokeWidth="1" />

      {/* Area fill */}
      {areaA && <path d={areaA} fill={`url(#tg-${metric})`} clipPath="url(#tc)" />}

      {/* Compare line (dashed) */}
      {pathB && (
        <path d={pathB} fill="none" stroke={color} strokeWidth="1.5"
          strokeDasharray="5 3" strokeOpacity="0.45" strokeLinecap="round"
          clipPath="url(#tc)" />
      )}

      {/* Main line */}
      {pathA && (
        <path d={pathA} fill="none" stroke={color} strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round" clipPath="url(#tc)" />
      )}

      {/* Hover crosshair */}
      {h !== null && (
        <line x1={ptA[h]![0]} x2={ptA[h]![0]} y1={PAD.top} y2={PAD.top + IH}
          stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="3 2" />
      )}

      {/* Compare dots */}
      {ptB?.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2} fill={color} fillOpacity="0.45" />
      ))}

      {/* Main dots */}
      {ptA.map(([x, y], i) => {
        const isAnom = anomalyDates.has(dataA[i]!.date)
        const isH = h === i
        if (isAnom) {
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={13} fill="rgba(255,69,58,0.07)" />
              <circle cx={x} cy={y} r={6.5} fill="rgba(255,69,58,0.16)"
                stroke="#ff453a" strokeWidth="1.5" strokeOpacity="0.55" />
              <circle cx={x} cy={y} r={3.5} fill="#ff453a" />
            </g>
          )
        }
        return (
          <circle key={i} cx={x} cy={y}
            r={isH ? 4.5 : 2.5}
            fill={color}
            stroke={color} strokeOpacity="0.35" strokeWidth={isH ? 3 : 0} />
        )
      })}

      {/* Hover tooltip */}
      {h !== null && (() => {
        const [hx, hy] = ptA[h]!
        const valA = vA[h]!
        const valB = vB?.[h]
        const showB = valB !== undefined && labelB
        const bH = showB ? 60 : 44
        const bW = 138
        const tx = Math.min(Math.max(hx - bW / 2, PAD.left), VW - PAD.right - bW)
        const ty = Math.max(PAD.top + 2, hy - bH - 14)
        return (
          <g>
            <rect x={tx} y={ty} width={bW} height={bH} rx="7"
              fill="#1c1c1e" stroke="rgba(10,132,255,0.28)" strokeWidth="1" />
            <text x={tx + 10} y={ty + 15} fontSize="10" fontWeight="600" fill="#64b5f6">
              {labels[h]}
            </text>
            <text x={tx + 10} y={ty + 32} fontSize="12" fontWeight="700" fill={color}>
              {valA.toFixed(1)}%
            </text>
            {showB && (
              <text x={tx + 10} y={ty + 48} fontSize="10" fill={color} fillOpacity="0.55">
                {valB!.toFixed(1)}% · {labelB}
              </text>
            )}
          </g>
        )
      })()}
    </svg>
  )
}

// ── Anomaly row ───────────────────────────────────────────────────────────────

const TYPE_ICON: Record<Anomaly['type'], string> = {
  completion_drop: '📉',
  step_spike:      '⚡',
  method_low:      '💳',
}

function AnomalyRow({ a }: { a: Anomaly }) {
  const isCrit = a.severity === 'critical'
  return (
    <div className={`anom-row ${isCrit ? 'anom-row--critical' : 'anom-row--warning'}`}>
      <span className="anom-icon">{TYPE_ICON[a.type]}</span>
      <div className="anom-content">
        <div className="anom-title-row">
          <span className="anom-title">{a.title}</span>
          <span className={`anom-badge ${isCrit ? 'anom-badge--critical' : 'anom-badge--warning'}`}>
            {isCrit ? 'Critical' : 'Warning'}
          </span>
        </div>
        <div className="anom-desc">{a.description}</div>
      </div>
      <div className={`anom-delta ${a.delta < 0 ? 'anom-delta--neg' : 'anom-delta--pos'}`}>
        {a.delta > 0 ? '+' : ''}{a.delta.toFixed(1)}%
      </div>
    </div>
  )
}

// ── Main export ───────────────────────────────────────────────────────────────

export function TrendView() {
  const [metric, setMetric]   = useState<MetricKey>('completion')
  const [compare, setCompare] = useState(false)
  const [periodA, setPeriodA] = useState<PeriodKey>('w3')
  const [periodB, setPeriodB] = useState<PeriodKey>('w2')

  const { allDaily, dailyMap, anomalies } = useMemo(() => {
    const allDaily = computeDailyMetrics(SESSIONS)
    const dailyMap: Record<string, DailyMetrics> = {}
    for (const d of allDaily) dailyMap[d.date] = d
    const anomalies = detectAnomalies(SESSIONS)
    return { allDaily, dailyMap, anomalies }
  }, [])

  const anomalyDates = useMemo(() => {
    const s = new Set<string>()
    for (const a of anomalies) if (a.date) s.add(a.date)
    return s
  }, [anomalies])

  const metricDef = METRICS.find(m => m.key === metric)!

  // Full-month data
  const monthLabels = allDaily.map(d => `Dec ${parseInt(d.date.split('-')[2]!)}`)

  // Compare period data
  const pA = PERIODS.find(p => p.key === periodA)!
  const pB = PERIODS.find(p => p.key === periodB)!
  const cmpA = pA.days.map(d => dailyMap[dateStr(d)]!).filter(Boolean)
  const cmpB = pB.days.map(d => dailyMap[dateStr(d)]!).filter(Boolean)
  const cmpLabels = pA.days.map((_, i) => `Day ${i + 1}`)

  const critCount = anomalies.filter(a => a.severity === 'critical').length
  const warnCount = anomalies.filter(a => a.severity === 'warning').length

  return (
    <div className="trend-layout">

      {/* ── Controls ── */}
      <div className="trend-controls">
        <div className="trend-metric-tabs">
          {METRICS.map(m => (
            <button
              key={m.key}
              className={`trend-mtab ${metric === m.key ? 'trend-mtab--active' : ''}`}
              style={metric === m.key ? { borderColor: m.color, color: m.color } : {}}
              onClick={() => setMetric(m.key)}
            >
              <span className="trend-mtab-dot" style={{ background: m.color }} />
              {m.label}
            </button>
          ))}
        </div>
        <button
          className={`trend-cmp-btn ${compare ? 'trend-cmp-btn--on' : ''}`}
          onClick={() => setCompare(c => !c)}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round">
            <polyline points="18 8 22 12 18 16" />
            <polyline points="6 8 2 12 6 16" />
            <line x1="2" y1="12" x2="22" y2="12" />
          </svg>
          Compare Periods
        </button>
      </div>

      {/* ── Metric description strip ── */}
      <div className="trend-metric-desc" style={{ borderColor: `${metricDef.color}30` }}>
        <span className="trend-metric-desc-dot" style={{ background: metricDef.color }} />
        <div className="trend-metric-desc-body">
          <span className="trend-metric-desc-name" style={{ color: metricDef.color }}>
            {metricDef.label}
          </span>
          <span className="trend-metric-desc-text">{metricDef.description}</span>
        </div>
        <span className={`trend-metric-goal ${metricDef.goal === 'high' ? 'trend-metric-goal--high' : 'trend-metric-goal--low'}`}>
          {metricDef.goal === 'high' ? '↑ Higher is better' : '↓ Lower is better'}
        </span>
      </div>

      {/* ── Period pickers ── */}
      {compare && (
        <div className="trend-period-bar">
          <div className="trend-period-group">
            <span className="trend-period-label">
              <span className="trend-pd-dot" style={{ background: metricDef.color }} />
              Period A
            </span>
            <select className="trend-period-sel" value={periodA}
              onChange={e => setPeriodA(e.target.value as PeriodKey)}>
              {PERIODS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
            </select>
          </div>
          <span className="trend-vs">vs</span>
          <div className="trend-period-group">
            <span className="trend-period-label">
              <span className="trend-pd-dot trend-pd-dot--b" style={{ background: metricDef.color }} />
              Period B
            </span>
            <select className="trend-period-sel" value={periodB}
              onChange={e => setPeriodB(e.target.value as PeriodKey)}>
              {PERIODS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
            </select>
          </div>
        </div>
      )}

      {/* ── Chart card ── */}
      <div className="card">
        <div className="trend-chart-hd">
          <div>
            <h2 className="card-title" style={{ margin: 0 }}>
              {compare
                ? `${metricDef.label}: ${pA.label} vs ${pB.label}`
                : `${metricDef.label} — Full Month (Dec 1–30)`}
            </h2>
            <p className="heatmap-hint" style={{ marginTop: 4 }}>
              {compare
                ? `Solid = ${pA.label} · Dashed = ${pB.label} · Red markers = anomalies`
                : 'Daily view · Red markers indicate detected anomalies'}
            </p>
          </div>
          {!compare && anomalyDates.size > 0 && (
            <div className="trend-chip-row">
              {critCount > 0 && <span className="trend-chip trend-chip--crit">{critCount} critical</span>}
              {warnCount > 0 && <span className="trend-chip trend-chip--warn">{warnCount} warning{warnCount > 1 ? 's' : ''}</span>}
            </div>
          )}
        </div>
        <div style={{ marginTop: 20 }}>
          {compare
            ? <TrendChart dataA={cmpA} dataB={cmpB} labelB={pB.label}
                labels={cmpLabels} metric={metric} color={metricDef.color} anomalyDates={anomalyDates} />
            : <TrendChart dataA={allDaily} labels={monthLabels}
                metric={metric} color={metricDef.color} anomalyDates={anomalyDates} />
          }
        </div>

        {/* Inline legend */}
        <div className="trend-legend">
          <div className="trend-legend-item">
            <svg width="24" height="8"><line x1="0" y1="4" x2="24" y2="4"
              stroke={metricDef.color} strokeWidth="2.5" strokeLinecap="round" /></svg>
            <span>{compare ? pA.label : 'Actual'}</span>
          </div>
          {compare && (
            <div className="trend-legend-item">
              <svg width="24" height="8"><line x1="0" y1="4" x2="24" y2="4"
                stroke={metricDef.color} strokeWidth="1.5" strokeDasharray="5 3" strokeOpacity="0.5" /></svg>
              <span>{pB.label}</span>
            </div>
          )}
          <div className="trend-legend-item">
            <svg width="14" height="14" viewBox="0 0 14 14">
              <circle cx="7" cy="7" r="6" fill="rgba(255,69,58,0.1)"
                stroke="#ff453a" strokeWidth="1.5" strokeOpacity="0.6" />
              <circle cx="7" cy="7" r="3.5" fill="#ff453a" />
            </svg>
            <span>Anomaly</span>
          </div>
        </div>
      </div>

      {/* ── Anomalies panel ── */}
      <div className="card">
        <div className="anom-header">
          <div>
            <h2 className="card-title" style={{ margin: 0 }}>Detected Anomalies</h2>
            <p className="heatmap-hint" style={{ marginTop: 3 }}>
              Patterns deviating significantly from baseline (z-score threshold)
            </p>
          </div>
          <div className="trend-chip-row">
            {critCount > 0 && <span className="trend-chip trend-chip--crit">{critCount} critical</span>}
            {warnCount > 0 && <span className="trend-chip trend-chip--warn">{warnCount} warning{warnCount > 1 ? 's' : ''}</span>}
            {anomalies.length === 0 && <span className="trend-chip trend-chip--ok">All clear</span>}
          </div>
        </div>
        <div className="anom-list">
          {anomalies.length === 0
            ? <div className="anom-empty">No anomalies detected in the current data range.</div>
            : anomalies.map(a => <AnomalyRow key={a.id} a={a} />)
          }
        </div>
      </div>
    </div>
  )
}
