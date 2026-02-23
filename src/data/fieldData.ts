export type FormStep = 'payment_entry' | 'shipping'

export interface FieldMetrics {
  id: string
  label: string
  placeholder: string
  avgTime: number       // seconds
  errors: number        // total validation errors across sessions
  abandonRate: number   // % of users who left after touching this field
  frictionScore: number // 0–100 composite
  colSpan?: number      // grid columns (1 or 2)
}

// Composite score: errors 40% + abandonRate 40% + time 20% (normalized)
function score(errors: number, abandonRate: number, avgTime: number): number {
  const e = Math.min(errors / 900, 1) * 40
  const a = (abandonRate / 35) * 40
  const t = Math.min(avgTime / 90, 1) * 20
  return Math.round(e + a + t)
}

export const PAYMENT_FIELDS: FieldMetrics[] = [
  {
    id: 'card_number',
    label: 'Card Number',
    placeholder: '1234 5678 9012 3456',
    avgTime: 38,
    errors: 720,
    abandonRate: 14.2,
    frictionScore: score(720, 14.2, 38),
    colSpan: 2,
  },
  {
    id: 'cardholder_name',
    label: 'Cardholder Name',
    placeholder: 'John Doe',
    avgTime: 18,
    errors: 140,
    abandonRate: 3.1,
    frictionScore: score(140, 3.1, 18),
    colSpan: 2,
  },
  {
    id: 'expiry',
    label: 'Expiry Date',
    placeholder: 'MM / YY',
    avgTime: 22,
    errors: 430,
    abandonRate: 8.7,
    frictionScore: score(430, 8.7, 22),
  },
  {
    id: 'cvv',
    label: 'CVV',
    placeholder: '•••',
    avgTime: 55,
    errors: 870,
    abandonRate: 31.4,
    frictionScore: score(870, 31.4, 55),
  },
  {
    id: 'billing_zip',
    label: 'Billing ZIP',
    placeholder: '110111',
    avgTime: 29,
    errors: 310,
    abandonRate: 9.8,
    frictionScore: score(310, 9.8, 29),
  },
]

export const SHIPPING_FIELDS: FieldMetrics[] = [
  {
    id: 'full_name',
    label: 'Full Name',
    placeholder: 'John Doe',
    avgTime: 14,
    errors: 90,
    abandonRate: 1.8,
    frictionScore: score(90, 1.8, 14),
    colSpan: 2,
  },
  {
    id: 'address_line1',
    label: 'Address',
    placeholder: 'Calle 93 #14-20',
    avgTime: 32,
    errors: 260,
    abandonRate: 7.2,
    frictionScore: score(260, 7.2, 32),
    colSpan: 2,
  },
  {
    id: 'city',
    label: 'City',
    placeholder: 'Bogotá',
    avgTime: 11,
    errors: 80,
    abandonRate: 2.1,
    frictionScore: score(80, 2.1, 11),
  },
  {
    id: 'state',
    label: 'State / Province',
    placeholder: 'Cundinamarca',
    avgTime: 24,
    errors: 190,
    abandonRate: 5.9,
    frictionScore: score(190, 5.9, 24),
  },
  {
    id: 'postal_code',
    label: 'Postal Code',
    placeholder: '110111',
    avgTime: 27,
    errors: 340,
    abandonRate: 11.3,
    frictionScore: score(340, 11.3, 27),
  },
  {
    id: 'phone',
    label: 'Phone',
    placeholder: '+57 300 123 4567',
    avgTime: 33,
    errors: 420,
    abandonRate: 13.5,
    frictionScore: score(420, 13.5, 33),
  },
]

export const FIELDS: Record<FormStep, FieldMetrics[]> = {
  payment_entry: PAYMENT_FIELDS,
  shipping: SHIPPING_FIELDS,
}
