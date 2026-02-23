import { computeDailyMetrics, STEP_LABELS } from './mockData'
import type { Session } from './mockData'
import { computeMethodStats } from './paymentData'

export interface Anomaly {
  id: string
  severity: 'warning' | 'critical'
  type: 'completion_drop' | 'step_spike' | 'method_low'
  title: string
  description: string
  date?: string
  step?: string
  method?: string
  value: number
  baseline: number
  delta: number
}

function calcStats(values: number[]) {
  const n = values.length
  if (n === 0) return { mean: 0, std: 0 }
  const mean = values.reduce((a, b) => a + b, 0) / n
  const std = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / n)
  return { mean, std }
}

export function detectAnomalies(sessions: Session[]): Anomaly[] {
  const anomalies: Anomaly[] = []
  const daily = computeDailyMetrics(sessions)
  const activeDays = daily.filter(d => d.total >= 50)

  // ── 1. Daily completion rate drops ──────────────────────────────────────────
  const { mean: cMean, std: cStd } = calcStats(activeDays.map(d => d.completionRate))

  for (const d of activeDays) {
    const z = cStd > 0 ? (d.completionRate - cMean) / cStd : 0
    if (z < -1.4) {
      anomalies.push({
        id: `comp-${d.date}`,
        severity: z < -2.2 ? 'critical' : 'warning',
        type: 'completion_drop',
        title: 'Completion Rate Drop',
        description: `Completion fell to ${d.completionRate.toFixed(1)}% on ${d.date} (avg ${cMean.toFixed(1)}%)`,
        date: d.date,
        value: d.completionRate,
        baseline: cMean,
        delta: d.completionRate - cMean,
      })
    }
  }

  // ── 2. Step abandonment spikes ───────────────────────────────────────────────
  const keySteps = ['shipping', 'payment_selection', 'payment_entry', 'authentication'] as const

  for (const step of keySteps) {
    const rates = activeDays.map(d => d.stepDropRates[step] ?? 0)
    const { mean: sMean, std: sStd } = calcStats(rates)

    for (const d of activeDays) {
      const rate = d.stepDropRates[step] ?? 0
      const z = sStd > 0 ? (rate - sMean) / sStd : 0
      if (z > 1.8) {
        const label = STEP_LABELS[step as keyof typeof STEP_LABELS]
        anomalies.push({
          id: `step-${step}-${d.date}`,
          severity: z > 2.8 ? 'critical' : 'warning',
          type: 'step_spike',
          title: `${label} Abandonment Spike`,
          description: `${rate.toFixed(1)}% drop-off at ${label} on ${d.date} (avg ${sMean.toFixed(1)}%)`,
          date: d.date,
          step,
          value: rate,
          baseline: sMean,
          delta: rate - sMean,
        })
      }
    }
  }

  // ── 3. Low-performing payment methods ───────────────────────────────────────
  const methods = computeMethodStats(sessions)
  const { mean: mMean, std: mStd } = calcStats(methods.map(m => m.completionRate))

  for (const m of methods) {
    const z = mStd > 0 ? (m.completionRate - mMean) / mStd : 0
    if (z < -1.2) {
      anomalies.push({
        id: `method-${m.method}`,
        severity: z < -2.0 ? 'critical' : 'warning',
        type: 'method_low',
        title: `${m.label} Low Completion`,
        description: `${m.label} has ${m.completionRate.toFixed(1)}% completion — below average (${mMean.toFixed(1)}%)`,
        method: m.method,
        value: m.completionRate,
        baseline: mMean,
        delta: m.completionRate - mMean,
      })
    }
  }

  return anomalies
    .sort((a, b) => {
      if (a.severity !== b.severity) return a.severity === 'critical' ? -1 : 1
      return Math.abs(b.delta) - Math.abs(a.delta)
    })
    .slice(0, 12)
}
