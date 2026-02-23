export type Country = 'CO' | 'PE' | 'CL'
export type Device = 'mobile' | 'desktop' | 'tablet'
export type PaymentMethod = 'CARD' | 'PSE' | 'NEQUI' | 'EFECTY' | 'PLIN' | 'YAPE'
export type FunnelStep =
  | 'cart'
  | 'shipping'
  | 'payment_selection'
  | 'payment_entry'
  | 'authentication'
  | 'success'

export const FUNNEL_STEPS: FunnelStep[] = [
  'cart',
  'shipping',
  'payment_selection',
  'payment_entry',
  'authentication',
  'success',
]

export const STEP_LABELS: Record<FunnelStep, string> = {
  cart: 'Cart',
  shipping: 'Shipping',
  payment_selection: 'Payment Selection',
  payment_entry: 'Payment Entry',
  authentication: 'Authentication',
  success: 'Success',
}

export interface Session {
  id: string
  date: string
  country: Country
  device: Device
  paymentMethod: PaymentMethod
  switchedFrom?: PaymentMethod   // set if user tried a different method first
  reachedStep: FunnelStep
  requires3DS: boolean
}

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!
}

function randomDate(start: Date, end: Date): string {
  const d = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
  return d.toISOString().split('T')[0]!
}

const COUNTRIES: Country[] = ['CO', 'PE', 'CL']
const DEVICES: Device[] = ['mobile', 'desktop', 'tablet']
export const METHODS: PaymentMethod[] = ['CARD', 'PSE', 'NEQUI', 'EFECTY', 'PLIN', 'YAPE']

// Drop-off probabilities per step (probability of NOT advancing)
const DROP_RATES: Record<FunnelStep, number> = {
  cart: 0.05,
  shipping: 0.12,
  payment_selection: 0.20,
  payment_entry: 0.28,
  authentication: 0.15,
  success: 0, // reaching success = completed
}

// Injected anomaly days for richer trend & anomaly demo data
const ANOMALY_DAYS: Partial<Record<string, Partial<Record<FunnelStep, number>>>> = {
  '2024-12-10': { authentication: 0.62 },  // simulated 3DS provider outage
  '2024-12-20': { payment_entry: 0.58 },   // simulated payment-form regression
  '2024-12-25': { cart: 0.32 },            // holiday abandonment spike
}

// 3DS likelihood per method
const REQUIRES_3DS: Record<PaymentMethod, number> = {
  CARD: 0.72, PSE: 0.0, NEQUI: 0.0, EFECTY: 0.0, PLIN: 0.05, YAPE: 0.05,
}

function simulateSession(id: number): Session {
  const country = randomItem(COUNTRIES)
  const device = randomItem(DEVICES)
  const paymentMethod = randomItem(METHODS)
  const start = new Date('2024-12-01')
  const end = new Date('2024-12-30')
  const date = randomDate(start, end)

  // ~28% of users try a different method first
  let switchedFrom: PaymentMethod | undefined
  if (Math.random() < 0.28) {
    const others = METHODS.filter((m) => m !== paymentMethod)
    switchedFrom = randomItem(others)
  }

  // Use day-specific drop rates when anomaly days are configured
  const dayRates = { ...DROP_RATES, ...(ANOMALY_DAYS[date] ?? {}) }

  let reachedStep: FunnelStep = 'cart'
  for (const step of FUNNEL_STEPS) {
    reachedStep = step
    if (Math.random() < (dayRates[step] ?? 0)) break
  }

  return {
    id: `session-${id}`,
    date,
    country,
    device,
    paymentMethod,
    switchedFrom,
    reachedStep,
    requires3DS: Math.random() < REQUIRES_3DS[paymentMethod],
  }
}

export const SESSIONS: Session[] = Array.from({ length: 5200 }, (_, i) => simulateSession(i))

export interface FunnelData {
  step: FunnelStep
  label: string
  users: number
  dropOff: number
  dropOffPct: number
}

export function computeFunnel(sessions: Session[]): FunnelData[] {
  const stepIndex = Object.fromEntries(FUNNEL_STEPS.map((s, i) => [s, i]))

  const counts = FUNNEL_STEPS.map((step) => {
    const idx = stepIndex[step]!
    return sessions.filter((s) => stepIndex[s.reachedStep]! >= idx).length
  })

  return FUNNEL_STEPS.map((step, i) => {
    const users = counts[i]!
    const next = counts[i + 1] ?? users
    const dropOff = users - next
    const dropOffPct = users > 0 ? (dropOff / users) * 100 : 0
    return { step, label: STEP_LABELS[step], users, dropOff, dropOffPct }
  })
}

export interface DailyMetrics {
  date: string
  total: number
  completionRate: number
  stepDropRates: Record<string, number>
}

export function computeDailyMetrics(sessions: Session[]): DailyMetrics[] {
  const stepIdx: Record<string, number> = {}
  FUNNEL_STEPS.forEach((s, i) => { stepIdx[s] = i })

  const byDate: Record<string, Session[]> = {}
  for (const s of sessions) {
    if (!byDate[s.date]) byDate[s.date] = []
    byDate[s.date]!.push(s)
  }

  const allDates: string[] = []
  for (let d = 1; d <= 30; d++) {
    allDates.push(`2024-12-${String(d).padStart(2, '0')}`)
  }

  return allDates.map(date => {
    const ds = byDate[date] ?? []
    const n = ds.length
    const completed = ds.filter(s => s.reachedStep === 'success').length
    const completionRate = n > 0 ? (completed / n) * 100 : 0

    const stepDropRates: Record<string, number> = {}
    for (let i = 0; i < FUNNEL_STEPS.length - 1; i++) {
      const step = FUNNEL_STEPS[i]!
      const atStep = ds.filter(s => stepIdx[s.reachedStep]! >= i).length
      const atNext = ds.filter(s => stepIdx[s.reachedStep]! >= i + 1).length
      stepDropRates[step] = atStep > 0 ? ((atStep - atNext) / atStep) * 100 : 0
    }

    return { date, total: n, completionRate, stepDropRates }
  })
}
