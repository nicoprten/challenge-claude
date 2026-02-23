# MercaMix — Checkout Friction Dashboard

A data analytics dashboard for visualizing checkout drop-off, payment method performance, and authentication friction across a simulated Latin American e-commerce checkout flow.

---

## How to Run

**Requirements:** Node.js 18+

```bash
# Install dependencies
npm install

# Start dev server (http://localhost:5173)
npm run dev

# Type-check + production build
npm run build

# Preview production build locally
npm run preview
```

No environment variables or backend required — all data is generated in-browser from the mock data module.

---

## Architecture Overview

### Tech Stack

| Technology     | Version | Why                                                                                                           |
| -------------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| **React**      | 19      | Component model fits the composable dashboard pattern; concurrent features available if needed                |
| **TypeScript** | 5.7     | Strict types on session data, funnel steps, and payment methods prevent entire classes of runtime bugs        |
| **Vite**       | 6.3     | Near-instant HMR, native ESM dev server, zero config for React + TS                                           |
| **Recharts**   | 2.15    | Included for potential chart extensions; current visualizations are custom-built with CSS for tighter control |
| **date-fns**   | 4.1     | Available for date formatting utilities                                                                       |

### Project Structure

```
src/
├── App.tsx                   # Shell: header, sidebar, page routing
├── index.css                 # All styles — CSS variables + component classes
├── main.tsx                  # React entry point
│
├── data/
│   ├── mockData.ts           # 5,200 session generator + funnel computation
│   ├── paymentData.ts        # Method stats + switch matrix computation
│   └── fieldData.ts          # Form field friction scores
│
├── data/
│   ├── anomalyData.ts        # Z-score anomaly detection (completion drops, step spikes, low methods)
│
└── components/
    ├── Sidebar.tsx            # Collapsible left nav
    ├── Filters.tsx            # Country / device / date filters
    ├── StatCards.tsx          # Summary KPI cards
    ├── FunnelChart.tsx        # Step-by-step drop-off bars
    ├── FrictionHeatmap.tsx    # Field-level friction (Shipping + Payment Entry)
    ├── PaymentJourney.tsx     # Method performance + switching matrix
    ├── AuthBreakdown.tsx      # 3DS impact table + funnel comparison
    └── TrendView.tsx          # Time-series line chart + period comparison + anomaly panel
```

---

## Key Design Decisions

### 1. All visualizations are custom, not charting-library components

Recharts is installed but the funnel bars, friction heatmap, auth table, and switch matrix are all built with CSS. This gave full control over interaction patterns (click-to-detail, hover popovers, animated bars) and avoided fighting a chart library's opinionated layout for dashboard-style UIs.

### 2. Friction score is a composite metric

```
frictionScore = errors×0.4 + abandonRate×0.4 + avgTime×0.2
```

Three signals combined into one 0–100 score lets a single color scale (green → red) communicate field health at a glance. Weights reflect that errors and abandonment are more actionable than time alone.

### 3. Mock data encodes realistic anomalies

Three injected anomaly days produce emergent patterns in the data:

- `2024-12-10` — 3DS provider outage (authentication drop rate spikes to 62%)
- `2024-12-20` — Payment form regression (payment_entry drop rate spikes to 58%)
- `2024-12-25` — Holiday abandonment spike (cart drop rate to 32%)

These make the Auth Breakdown and Funnel pages tell a real story rather than showing uniform noise.

### 4. Color language is consistent across all three pages

| Color     | Meaning                                 |
| --------- | --------------------------------------- |
| 🟢 Green  | Good — low friction, high completion    |
| 🔵 Blue   | Acceptable — moderate, worth monitoring |
| 🟠 Orange | Warning — elevated friction/drop-off    |
| 🔴 Red    | Critical — requires attention           |

The same thresholds (≥25% drop = red, ≥15% = orange) are used in the funnel chart, auth table, and funnel overlay so context-switching between pages doesn't require relearning the scale.

### 5. Progressive disclosure for detail data

Friction heatmap and payment journey both show a summary grid with a detail panel that appears on click. This avoids overwhelming the initial view while keeping deeper data one interaction away — no navigation required.

### 6. Sidebar collapse is purely CSS width transition

The sidebar stores `collapsed: boolean` locally. When collapsed, text labels are hidden via conditional rendering and the `nav` width transitions from `220px → 56px`. Icon-only mode preserves navigability; native `title` tooltips provide labels without any JS.

---
