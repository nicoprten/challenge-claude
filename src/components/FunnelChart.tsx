import { useState } from 'react'
import type { FunnelData, FunnelStep } from '../data/mockData'

interface Props {
  data: FunnelData[]
}

const STEP_DESCRIPTIONS: Record<FunnelStep, string> = {
  cart: 'User has items in their cart and begins the checkout process.',
  shipping: 'User enters or confirms their delivery address and shipping method.',
  payment_selection: 'User chooses a payment method (card, PSE, wallet, etc.).',
  payment_entry: 'User fills in the payment details such as card number, expiry, and CVV.',
  authentication: 'User completes 3DS verification or other authentication challenge.',
  success: 'Payment was processed and the order was confirmed.',
}

function getDropColor(pct: number): { bar: string; badge: string; text: string } {
  if (pct >= 25) return { bar: 'linear-gradient(90deg,#c0392b,#ff453a)', badge: 'rgba(255,69,58,0.12)', text: '#ff6b6b' }
  if (pct >= 15) return { bar: 'linear-gradient(90deg,#cc7a00,#ff9f0a)', badge: 'rgba(255,159,10,0.12)', text: '#ffb340' }
  return { bar: 'linear-gradient(90deg,#0060d0,#0a84ff)', badge: 'rgba(10,132,255,0.12)', text: '#64b5f6' }
}

function InfoIcon({ step }: { step: FunnelStep }) {
  const [visible, setVisible] = useState(false)

  return (
    <span className="info-icon-wrap">
      <button
        className="info-icon"
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        onClick={() => setVisible((v) => !v)}
        aria-label="More info"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="16" x2="12" y2="12"/>
          <line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
      </button>
      {visible && (
        <span className="info-popover">
          <span className="info-popover-title">{step.replace(/_/g, ' ')}</span>
          {STEP_DESCRIPTIONS[step]}
        </span>
      )}
    </span>
  )
}

export function FunnelChart({ data }: Props) {
  const maxVal = data[0]?.users ?? 1

  return (
    <div className="card">
      <h2 className="card-title">Checkout Funnel</h2>

      <div className="funnel-list">
        {data.map((d, i) => {
          const colors = getDropColor(d.dropOffPct)
          const widthPct = (d.users / maxVal) * 100

          return (
            <div key={d.step} className="funnel-row">
              {/* Step label + info icon */}
              <div className="funnel-label">
                <span className="funnel-index">{i + 1}</span>
                <span className="funnel-name">{d.label}</span>
                <InfoIcon step={d.step} />
              </div>

              {/* Progress bar */}
              <div className="funnel-bar-track">
                <div
                  className="funnel-bar-fill"
                  style={{ width: `${widthPct}%`, background: colors.bar }}
                />
              </div>

              {/* Metrics always visible */}
              <div className="funnel-metrics">
                <span className="funnel-users">{d.users.toLocaleString()}</span>
                {d.dropOff > 0 && (
                  <span
                    className="funnel-drop"
                    style={{ background: colors.badge, color: colors.text, border: `1px solid ${colors.text}22` }}
                  >
                    ↓ {d.dropOff.toLocaleString()} &nbsp;·&nbsp; −{d.dropOffPct.toFixed(1)}%
                  </span>
                )}
                {d.dropOff === 0 && (
                  <span className="funnel-drop funnel-drop--ok">✓ completed</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
