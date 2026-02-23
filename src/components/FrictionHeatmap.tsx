import { useState } from 'react'
import { FIELDS, type FieldMetrics, type FormStep } from '../data/fieldData'

const TABS: { id: FormStep; label: string; icon: string }[] = [
  { id: 'shipping', label: 'Shipping Address', icon: '📦' },
  { id: 'payment_entry', label: 'Payment Entry', icon: '💳' },
]

function frictionColor(score: number): { bg: string; border: string; text: string; label: string } {
  if (score >= 70) return { bg: 'rgba(255,69,58,0.15)',  border: 'rgba(255,69,58,0.4)',  text: '#ff453a', label: 'High' }
  if (score >= 45) return { bg: 'rgba(255,159,10,0.12)', border: 'rgba(255,159,10,0.35)', text: '#ff9f0a', label: 'Medium' }
  if (score >= 20) return { bg: 'rgba(10,132,255,0.1)',  border: 'rgba(10,132,255,0.3)',  text: '#0a84ff', label: 'Low' }
  return               { bg: 'rgba(48,209,88,0.08)',  border: 'rgba(48,209,88,0.25)',  text: '#30d158', label: 'Minimal' }
}

function LegendInfoIcon({ color, range, desc }: { color: string; range: string; desc: string }) {
  const [visible, setVisible] = useState(false)
  return (
    <span className="info-icon-wrap">
      <button
        className="info-icon"
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        aria-label="Severity info"
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.15"/>
          <circle cx="12" cy="8" r="1.5" fill="currentColor"/>
          <rect x="10.75" y="11" width="2.5" height="6" rx="1.25" fill="currentColor"/>
        </svg>
      </button>
      {visible && (
        <span className="info-popover" style={{ width: 220 }}>
          <span className="info-popover-title" style={{ color }}>Score {range}</span>
          {desc}
        </span>
      )}
    </span>
  )
}

function ScoreBar({ score }: { score: number }) {
  const color = frictionColor(score)
  return (
    <div className="score-bar-track">
      <div
        className="score-bar-fill"
        style={{ width: `${score}%`, background: color.text }}
      />
    </div>
  )
}

function FieldCard({ field, selected, onClick }: {
  field: FieldMetrics
  selected: boolean
  onClick: () => void
}) {
  const color = frictionColor(field.frictionScore)

  return (
    <button
      className={`field-card ${selected ? 'field-card--selected' : ''}`}
      style={{
        background: selected ? color.bg : 'var(--surface2)',
        borderColor: selected ? color.border : 'var(--border)',
      }}
      onClick={onClick}
    >
      <div className="field-card-top">
        <span className="field-card-label">{field.label}</span>
        <span className="field-card-badge" style={{ background: color.bg, color: color.text, borderColor: color.border }}>
          {color.label}
        </span>
      </div>

      <div className="field-card-bottom">
        <div className="field-card-score-label">
          <span className="field-card-score-title">Friction Score</span>
        </div>
        <ScoreBar score={field.frictionScore} />
        <span className="field-card-score" style={{ color: color.text }}>
          {field.frictionScore}<span className="field-card-score-max">/100</span>
        </span>
      </div>

    </button>
  )
}

function DetailPanel({ field }: { field: FieldMetrics }) {
  const color = frictionColor(field.frictionScore)

  return (
    <div className="detail-panel">
      <div className="detail-panel-header">
        <span className="detail-panel-title">{field.label}</span>
        <span className="detail-badge" style={{ background: color.bg, color: color.text, borderColor: color.border }}>
          Score {field.frictionScore}/100
        </span>
      </div>

      <div className="detail-metrics">
        <div className="detail-metric">
          <span className="detail-metric-icon">⏱</span>
          <div>
            <span className="detail-metric-label">Avg. time on field</span>
            <span className="detail-metric-value">{field.avgTime}s</span>
          </div>
        </div>

        <div className="detail-metric">
          <span className="detail-metric-icon">⚠️</span>
          <div>
            <span className="detail-metric-label">Validation errors</span>
            <span className="detail-metric-value">{field.errors.toLocaleString()}</span>
          </div>
        </div>

        <div className="detail-metric">
          <span className="detail-metric-icon">🚪</span>
          <div>
            <span className="detail-metric-label">Abandonment rate</span>
            <span className="detail-metric-value" style={{ color: field.abandonRate > 15 ? '#ff453a' : 'var(--text)' }}>
              {field.abandonRate}%
            </span>
          </div>
        </div>
      </div>

      <div className="detail-insight">
        <span className="detail-insight-label">Insight</span>
        <p className="detail-insight-text">{getInsight(field)}</p>
      </div>
    </div>
  )
}

function getInsight(f: FieldMetrics): string {
  if (f.id === 'cvv') return 'CVV is the highest friction field — users often feel anxious sharing it or don\'t know where to find it on their card.'
  if (f.id === 'card_number') return 'Users frequently mistype card numbers. Consider adding real-time card brand detection to provide instant feedback.'
  if (f.id === 'expiry') return 'Format confusion (MM/YY vs MM/YYYY) causes most validation errors. Auto-formatting on input reduces errors significantly.'
  if (f.id === 'billing_zip') return 'Many users skip or enter their shipping ZIP instead of billing ZIP. A clear label or autofill hint can help.'
  if (f.id === 'postal_code') return 'Postal code formats vary by country. Inline validation with country-aware rules reduces errors.'
  if (f.id === 'phone') return 'Country code confusion is the main driver of errors. A phone flag selector with auto-prefix improves completion.'
  if (f.id === 'address_line1') return 'Users hesitate on address format. Autocomplete via Google Places can cut time and errors significantly.'
  if (f.id === 'state') return 'Dropdown or free text inconsistency causes friction. A searchable dropdown with state abbreviations works best.'
  return 'This field shows moderate friction. Monitor for format validation issues and consider inline error messages.'
}

export function FrictionHeatmap() {
  const [activeTab, setActiveTab] = useState<FormStep>('shipping')
  const [selectedField, setSelectedField] = useState<FieldMetrics | null>(FIELDS['shipping'][0] ?? null)

  function handleTabChange(tab: FormStep) {
    setActiveTab(tab)
    setSelectedField(FIELDS[tab][0] ?? null)
  }

  const fields = FIELDS[activeTab]

  return (
    <div className="card">
      <div className="heatmap-header">
        <div>
          <h2 className="card-title" style={{ margin: 0 }}>Field-Level Friction Heatmap</h2>
          <p className="heatmap-hint">Click a field to inspect</p>
        </div>
        <div className="heatmap-tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`heatmap-tab ${activeTab === t.id ? 'heatmap-tab--active' : ''}`}
              onClick={() => handleTabChange(t.id)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="heatmap-legend">
        {[
          { label: 'Minimal', color: '#30d158', range: '0–19', desc: 'Very low friction. Users complete this field quickly with few errors.' },
          { label: 'Low',     color: '#0a84ff', range: '20–44', desc: 'Occasional errors or hesitation, but most users complete it without issues.' },
          { label: 'Medium',  color: '#ff9f0a', range: '45–69', desc: 'Noticeable friction. Users spend extra time, trigger validation errors, or abandon.' },
          { label: 'High',    color: '#ff453a', range: '70–100', desc: 'Critical friction point. High abandonment and error rates — needs immediate attention.' },
        ].map((l) => (
          <span key={l.label} className="legend-item">
            <span className="legend-dot" style={{ background: l.color }} />
            {l.label}
            <LegendInfoIcon color={l.color} range={l.range} desc={l.desc} />
          </span>
        ))}
      </div>

      <div className="heatmap-body">
        <div className="fields-grid">
          {fields.map((f) => (
            <FieldCard
              key={f.id}
              field={f}
              selected={selectedField?.id === f.id}
              onClick={() => setSelectedField(f)}
            />
          ))}
        </div>

        {selectedField && <DetailPanel field={selectedField} />}
      </div>
    </div>
  )
}
