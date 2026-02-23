import { useMemo, useState } from 'react'
import { SESSIONS, FUNNEL_STEPS, STEP_LABELS } from '../data/mockData'
import { computeMethodStats, METHOD_ICONS } from '../data/paymentData'

// ── Column Info Icon ──────────────────────────────────────────────────────────
function ColInfo({ text }: { text: string }) {
  const [visible, setVisible] = useState(false)
  return (
    <span className='info-icon-wrap' style={{ marginLeft: 5 }}>
      <button
        className='info-icon'
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        aria-label='Column info'
      >
        <svg width='11' height='11' viewBox='0 0 24 24' fill='currentColor'>
          <circle cx='12' cy='12' r='10' fill='currentColor' opacity='0.15'/>
          <circle cx='12' cy='8' r='1.5' fill='currentColor'/>
          <rect x='10.75' y='11' width='2.5' height='6' rx='1.25' fill='currentColor'/>
        </svg>
      </button>
      {visible && (
        <span className='info-popover info-popover--down' style={{ width: 210 }}>{text}</span>
      )}
    </span>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function rateColor(rate: number) {
  if (rate >= 55) return '#30d158'
  if (rate >= 35) return '#ff9f0a'
  return '#ff453a'
}

function penaltyColor(delta: number) {
  if (delta <= 5)  return '#30d158'
  if (delta <= 15) return '#ff9f0a'
  return '#ff453a'
}

// ── Auth Impact Table (A) ─────────────────────────────────────────────────────
function AuthTable() {
  const stats = useMemo(() => computeMethodStats(SESSIONS), [])

  return (
    <div className='card'>
      <div>
        <h2 className='card-title' style={{ margin: 0 }}>Auth Impact by Payment Method</h2>
        <p className='heatmap-hint'>How 3DS authentication affects completion rates per method</p>
      </div>

      <div className='auth-table-wrap'>
        <table className='auth-table'>
          <thead>
            <tr>
              <th className='auth-th'>Method<ColInfo text='Payment method selected by the user during checkout.' /></th>
              <th className='auth-th auth-th--right'>Selections<ColInfo text='Total number of sessions where this payment method was chosen.' /></th>
              <th className='auth-th auth-th--right'>3DS Rate<ColInfo text='% of sessions with this method that were flagged for 3DS authentication.' /></th>
              <th className='auth-th auth-th--right'>Completion w/ 3DS<ColInfo text='% of sessions that completed checkout when 3DS authentication was required.' /></th>
              <th className='auth-th auth-th--right'>Completion w/o 3DS<ColInfo text='% of sessions that completed checkout when no authentication challenge was triggered.' /></th>
              <th className='auth-th auth-th--right'>3DS Penalty<ColInfo text='Difference in completion rate between 3DS and no-auth sessions. Negative = 3DS hurts conversions.' /></th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => {
              const penalty = s.completionNo3DS - s.completion3DS
              return (
                <tr key={s.method} className='auth-tr'>
                  <td className='auth-td'>
                    <span className='auth-method-cell'>
                      <span className='auth-method-icon'>{METHOD_ICONS[s.method]}</span>
                      <span className='auth-method-name'>{s.label}</span>
                    </span>
                  </td>

                  <td className='auth-td auth-td--right'>
                    <span className='auth-val-muted'>{s.selections.toLocaleString()}</span>
                  </td>

                  <td className='auth-td auth-td--right'>
                    {s.rate3DS > 0 ? (
                      <span className='auth-badge auth-badge--3ds'>{s.rate3DS.toFixed(0)}%</span>
                    ) : (
                      <span className='auth-badge auth-badge--none'>—</span>
                    )}
                  </td>

                  <td className='auth-td auth-td--right'>
                    <span className='auth-rate-cell'>
                      <span className='auth-rate-bar-track'>
                        <span
                          className='auth-rate-bar-fill'
                          style={{ width: `${s.completion3DS}%`, background: rateColor(s.completion3DS) }}
                        />
                      </span>
                      <span style={{ color: rateColor(s.completion3DS), fontWeight: 600, fontSize: 13 }}>
                        {s.with3DS > 0 ? `${s.completion3DS.toFixed(1)}%` : '—'}
                      </span>
                    </span>
                  </td>

                  <td className='auth-td auth-td--right'>
                    <span className='auth-rate-cell'>
                      <span className='auth-rate-bar-track'>
                        <span
                          className='auth-rate-bar-fill'
                          style={{ width: `${s.completionNo3DS}%`, background: rateColor(s.completionNo3DS) }}
                        />
                      </span>
                      <span style={{ color: rateColor(s.completionNo3DS), fontWeight: 600, fontSize: 13 }}>
                        {s.without3DS > 0 ? `${s.completionNo3DS.toFixed(1)}%` : '—'}
                      </span>
                    </span>
                  </td>

                  <td className='auth-td auth-td--right'>
                    {s.with3DS > 0 && s.without3DS > 0 ? (
                      <span
                        className='auth-penalty'
                        style={{ color: penaltyColor(penalty), background: `${penaltyColor(penalty)}18`, borderColor: `${penaltyColor(penalty)}33` }}
                      >
                        {penalty > 0 ? `−${penalty.toFixed(1)}pp` : `+${Math.abs(penalty).toFixed(1)}pp`}
                      </span>
                    ) : (
                      <span className='auth-val-muted'>n/a</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p className='auth-table-note'>
        <strong>3DS Penalty</strong> = difference in completion rate between sessions with and without 3DS authentication. Negative values mean 3DS reduces conversions.
      </p>
    </div>
  )
}

// ── Auth Funnel Overlay (C) ───────────────────────────────────────────────────
function FunnelRow({
  label, index,
  with3DS, total3DS,
  noAuth, totalNoAuth,
}: {
  label: string; index: number
  with3DS: number; total3DS: number
  noAuth: number; totalNoAuth: number
}) {
  const pct3DS   = total3DS   ? (with3DS / total3DS)   * 100 : 0
  const pctNoAuth = totalNoAuth ? (noAuth  / totalNoAuth) * 100 : 0

  const drop3DS   = index > 0 ? 100 - pct3DS   : null
  const dropNoAuth = index > 0 ? 100 - pctNoAuth : null

  const barColor3DS   = drop3DS   != null && drop3DS   > 25 ? '#ff453a' : drop3DS != null && drop3DS > 12 ? '#ff9f0a' : '#0a84ff'
  const barColorNoAuth = dropNoAuth != null && dropNoAuth > 25 ? '#ff453a' : dropNoAuth != null && dropNoAuth > 12 ? '#ff9f0a' : '#30d158'

  return (
    <div className='af-row'>
      <div className='af-step-label'>
        <span className='af-step-index'>{index + 1}</span>
        <span className='af-step-name'>{label}</span>
      </div>

      {/* 3DS column */}
      <div className='af-col'>
        <div className='af-bar-track'>
          <div className='af-bar-fill' style={{ width: `${pct3DS}%`, background: barColor3DS }} />
        </div>
        <div className='af-col-meta'>
          <span className='af-col-count'>{with3DS.toLocaleString()}</span>
          {drop3DS != null && (
            <span className='af-col-drop' style={{ color: drop3DS > 20 ? '#ff453a' : drop3DS > 10 ? '#ff9f0a' : 'var(--muted)' }}>
              ↓{drop3DS.toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      {/* No Auth column */}
      <div className='af-col'>
        <div className='af-bar-track'>
          <div className='af-bar-fill' style={{ width: `${pctNoAuth}%`, background: barColorNoAuth }} />
        </div>
        <div className='af-col-meta'>
          <span className='af-col-count'>{noAuth.toLocaleString()}</span>
          {dropNoAuth != null && (
            <span className='af-col-drop' style={{ color: dropNoAuth > 20 ? '#ff453a' : dropNoAuth > 10 ? '#ff9f0a' : 'var(--muted)' }}>
              ↓{dropNoAuth.toFixed(1)}%
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function AuthFunnelOverlay() {
  const sessions3DS   = useMemo(() => SESSIONS.filter((s) => s.requires3DS),  [])
  const sessionsNoAuth = useMemo(() => SESSIONS.filter((s) => !s.requires3DS), [])

  const stepIndex = Object.fromEntries(FUNNEL_STEPS.map((s, i) => [s, i]))

  // users who reached or passed each step
  function usersAt(sessions: typeof SESSIONS, step: string) {
    return sessions.filter((s) => stepIndex[s.reachedStep]! >= stepIndex[step]!).length
  }

  return (
    <div className='card'>
      <div>
        <h2 className='card-title' style={{ margin: 0 }}>Funnel Comparison by Auth Type</h2>
        <p className='heatmap-hint'>
          Sessions are split into two groups based on whether the payment processor flagged them for 3DS authentication.
          Both groups go through the same funnel — the comparison reveals where 3DS friction causes extra drop-off.
        </p>
      </div>

      {/* Column headers */}
      <div className='af-headers'>
        <div className='af-header-spacer' />
        <div className='af-header af-header--3ds'>
          <span className='af-header-badge af-header-badge--3ds'>3DS Required</span>
          <span className='af-header-count'>{sessions3DS.length.toLocaleString()} sessions · flagged for authentication</span>
        </div>
        <div className='af-header af-header--noauth'>
          <span className='af-header-badge af-header-badge--noauth'>No Authentication</span>
          <span className='af-header-count'>{sessionsNoAuth.length.toLocaleString()} sessions · no challenge triggered</span>
        </div>
      </div>

      <div className='af-list'>
        {FUNNEL_STEPS.map((step, i) => (
          <FunnelRow
            key={step}
            label={STEP_LABELS[step]}
            index={i}
            with3DS={usersAt(sessions3DS, step)}
            total3DS={sessions3DS.length}
            noAuth={usersAt(sessionsNoAuth, step)}
            totalNoAuth={sessionsNoAuth.length}
          />
        ))}
      </div>

      {/* Summary callout */}
      <div className='af-callout'>
        <svg width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
          <circle cx='12' cy='12' r='10'/><line x1='12' y1='16' x2='12' y2='12'/><line x1='12' y1='8' x2='12.01' y2='8'/>
        </svg>
        <span>
          Both groups follow the same funnel path. Drop-offs at <strong>Cart</strong>, <strong>Shipping</strong>, and <strong>Payment Selection</strong> are naturally similar since 3DS hasn't kicked in yet.
          The gap widens at <strong>Authentication</strong> — this is where users flagged for 3DS face the extra challenge and abandon at a higher rate.
        </span>
      </div>
    </div>
  )
}

// ── Page export ───────────────────────────────────────────────────────────────
export function AuthBreakdown() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <AuthTable />
      <AuthFunnelOverlay />
    </div>
  )
}
