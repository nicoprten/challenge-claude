import { useState } from 'react'

export type Page = 'funnel' | 'payments' | 'auth' | 'trends'

interface NavItem {
  id: Page
  label: string
  sublabel: string
  icon: React.ReactNode
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'funnel',
    label: 'Checkout Funnel',
    sublabel: 'Drop-off & friction',
    icon: (
      <svg
        width='16'
        height='16'
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
      >
        <polygon points='22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3' />
      </svg>
    ),
  },
  {
    id: 'payments',
    label: 'Payment Journey',
    sublabel: 'Methods & switching',
    icon: (
      <svg
        width='16'
        height='16'
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
      >
        <rect x='1' y='4' width='22' height='16' rx='2' ry='2' />
        <line x1='1' y1='10' x2='23' y2='10' />
      </svg>
    ),
  },
  {
    id: 'auth',
    label: 'Auth Breakdown',
    sublabel: '3DS vs no auth',
    icon: (
      <svg
        width='16'
        height='16'
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
      >
        <path d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' />
      </svg>
    ),
  },
  {
    id: 'trends',
    label: 'Friction Trends',
    sublabel: 'Time-series & anomalies',
    icon: (
      <svg
        width='16'
        height='16'
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
      >
        <polyline points='22 12 18 12 15 21 9 3 6 12 2 12' />
      </svg>
    ),
  },
]

interface Props {
  page: Page
  onNavigate: (p: Page) => void
}

export function Sidebar({ page, onNavigate }: Props) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <nav className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
      {/* Nav items */}
      {NAV_ITEMS.map((item) => (
        <button
          key={item.id}
          className={`sidebar-item ${page === item.id ? 'sidebar-item--active' : ''} ${collapsed ? 'sidebar-item--icon-only' : ''}`}
          onClick={() => onNavigate(item.id)}
          title={collapsed ? item.label : undefined}
        >
          <span className='sidebar-item-icon'>{item.icon}</span>
          {!collapsed && (
            <div className='sidebar-item-text'>
              <span className='sidebar-item-label'>{item.label}</span>
              <span className='sidebar-item-sub'>{item.sublabel}</span>
            </div>
          )}
        </button>
      ))}

      {/* Floating toggle — sits on the right border, vertically centered */}
      <button
        className='sidebar-toggle'
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand' : 'Collapse'}
      >
        <svg
          width='12'
          height='12'
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2.5'
          strokeLinecap='round'
          strokeLinejoin='round'
          style={{
            transform: collapsed ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.25s',
          }}
        >
          <polyline points='15 18 9 12 15 6' />
        </svg>
      </button>
    </nav>
  )
}
