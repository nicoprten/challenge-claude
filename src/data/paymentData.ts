import type { Session } from './mockData'
import { METHODS } from './mockData'

export type { PaymentMethod } from './mockData'

export const METHOD_LABELS: Record<string, string> = {
  CARD: 'Credit / Debit Card',
  PSE: 'PSE',
  NEQUI: 'Nequi',
  EFECTY: 'Efecty',
  PLIN: 'Plin',
  YAPE: 'Yape',
}

export const METHOD_ICONS: Record<string, string> = {
  CARD: '💳',
  PSE:  '🏦',
  NEQUI:'🟣',
  EFECTY:'🟡',
  PLIN: '🔵',
  YAPE: '🟢',
}

export interface MethodStats {
  method: string
  label: string
  icon: string
  selections: number       // users who reached payment_selection with this method
  completions: number      // users who reached success
  completionRate: number   // completions / selections * 100
  with3DS: number
  without3DS: number
  rate3DS: number          // % of selections that required 3DS
  completion3DS: number    // completion rate when 3DS required
  completionNo3DS: number  // completion rate when no 3DS
}

export interface SwitchEntry {
  from: string
  to: string
  count: number
}

const STEP_ORDER = ['cart','shipping','payment_selection','payment_entry','authentication','success']

function reachedOrPast(session: Session, step: string): boolean {
  return STEP_ORDER.indexOf(session.reachedStep) >= STEP_ORDER.indexOf(step)
}

export function computeMethodStats(sessions: Session[]): MethodStats[] {
  return METHODS.map((method) => {
    const selected = sessions.filter(
      (s) => s.paymentMethod === method && reachedOrPast(s, 'payment_selection')
    )
    const completed = selected.filter((s) => s.reachedStep === 'success')

    const with3DS    = selected.filter((s) => s.requires3DS)
    const without3DS = selected.filter((s) => !s.requires3DS)

    const comp3DS   = with3DS.filter((s) => s.reachedStep === 'success').length
    const compNo3DS = without3DS.filter((s) => s.reachedStep === 'success').length

    return {
      method,
      label: METHOD_LABELS[method]!,
      icon:  METHOD_ICONS[method]!,
      selections:      selected.length,
      completions:     completed.length,
      completionRate:  selected.length ? (completed.length / selected.length) * 100 : 0,
      with3DS:         with3DS.length,
      without3DS:      without3DS.length,
      rate3DS:         selected.length ? (with3DS.length / selected.length) * 100 : 0,
      completion3DS:   with3DS.length    ? (comp3DS   / with3DS.length)    * 100 : 0,
      completionNo3DS: without3DS.length ? (compNo3DS / without3DS.length) * 100 : 0,
    }
  }).sort((a, b) => b.selections - a.selections)
}

export function computeSwitchMatrix(sessions: Session[]): SwitchEntry[] {
  const matrix: Record<string, Record<string, number>> = {}

  for (const s of sessions) {
    if (!s.switchedFrom || s.switchedFrom === s.paymentMethod) continue
    if (!matrix[s.switchedFrom]) matrix[s.switchedFrom] = {}
    matrix[s.switchedFrom]![s.paymentMethod] =
      (matrix[s.switchedFrom]![s.paymentMethod] ?? 0) + 1
  }

  const entries: SwitchEntry[] = []
  for (const from of METHODS) {
    for (const to of METHODS) {
      if (from === to) continue
      const count = matrix[from]?.[to] ?? 0
      if (count > 0) entries.push({ from, to, count })
    }
  }
  return entries.sort((a, b) => b.count - a.count)
}
