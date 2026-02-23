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
const METHODS: PaymentMethod[] = ['CARD', 'PSE', 'NEQUI', 'EFECTY', 'PLIN', 'YAPE']

// Drop-off probabilities per step (probability of NOT advancing)
const DROP_RATES: Record<FunnelStep, number> = {
  cart: 0.05,
  shipping: 0.12,
  payment_selection: 0.20,
  payment_entry: 0.28,
  authentication: 0.15,
  success: 0, // reaching success = completed
}

function simulateSession(id: number): Session {
  const country = randomItem(COUNTRIES)
  const device = randomItem(DEVICES)
  const paymentMethod = randomItem(METHODS)
  const start = new Date('2024-12-01')
  const end = new Date('2024-12-30')

  let reachedStep: FunnelStep = 'cart'

  for (const step of FUNNEL_STEPS) {
    reachedStep = step
    const dropRate = DROP_RATES[step]
    if (Math.random() < dropRate) break
  }

  return {
    id: `session-${id}`,
    date: randomDate(start, end),
    country,
    device,
    paymentMethod,
    reachedStep,
    requires3DS: Math.random() > 0.4,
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
