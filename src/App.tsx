import { useEffect, useMemo, useRef, useState } from 'react'
import { SESSIONS, computeFunnel } from './data/mockData'
import { FunnelChart } from './components/FunnelChart'
import { Filters, type FilterState } from './components/Filters'
import { StatCards } from './components/StatCards'
import { FrictionHeatmap } from './components/FrictionHeatmap'
import { PaymentJourney } from './components/PaymentJourney'
import { AuthBreakdown } from './components/AuthBreakdown'
import { TrendView } from './components/TrendView'
import { Sidebar, type Page } from './components/Sidebar'

const DEFAULT_FILTERS: FilterState = {
  country: 'ALL',
  device: 'ALL',
  dateFrom: '2024-12-01',
  dateTo: '2024-12-30',
}

const USER = { name: 'Alex Rivera', email: 'alex@mercamix.io', initials: 'AR' }

const PAGE_TITLES: Record<Page, { title: string; sub: string }> = {
  funnel:   { title: 'Checkout Funnel',   sub: 'Drop-off analysis & field friction' },
  payments: { title: 'Payment Journey',   sub: 'Method performance & switching patterns' },
  auth:     { title: 'Auth Breakdown',    sub: '3DS vs no-authentication — impact on completion rates' },
  trends:   { title: 'Friction Trends',   sub: 'Time-series metrics & anomaly detection' },
}

const VALID_PAGES: Page[] = ['funnel', 'payments', 'auth', 'trends']

function getPageFromHash(): Page {
  const hash = window.location.hash.replace('#', '') as Page
  return VALID_PAGES.includes(hash) ? hash : 'funnel'
}

export default function App() {
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)
  const [menuOpen, setMenuOpen] = useState(false)
  const [page, setPage] = useState<Page>(getPageFromHash)
  const menuRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    return SESSIONS.filter((s) => {
      if (filters.country !== 'ALL' && s.country !== filters.country) return false
      if (filters.device !== 'ALL' && s.device !== filters.device) return false
      if (s.date < filters.dateFrom || s.date > filters.dateTo) return false
      return true
    })
  }, [filters])

  const funnelData = useMemo(() => computeFunnel(filtered), [filtered])

  // Sync hash → state when user hits back/forward
  useEffect(() => {
    function onHashChange() { setPage(getPageFromHash()) }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const { title, sub } = PAGE_TITLES[page]

  return (
    <div className='app'>
      <header className='header'>
        <div className='header-inner'>
          <div className='header-logo'>
            <div className='header-logo-dot'>M</div>
            <div>
              <h1 className='header-title'>MercaMix</h1>
              <p className='header-sub'>Checkout Friction Dashboard</p>
            </div>
          </div>

          <div className='header-right' ref={menuRef}>
            <button
              className='user-avatar'
              onClick={() => setMenuOpen((o) => !o)}
              aria-label='User menu'
            >
              {USER.initials}
            </button>

            {menuOpen && (
              <div className='user-menu'>
                <div className='user-menu-header'>
                  <div className='user-menu-avatar'>{USER.initials}</div>
                  <div>
                    <div className='user-menu-name'>{USER.name}</div>
                    <div className='user-menu-email'>{USER.email}</div>
                  </div>
                </div>
                <div className='user-menu-divider' />
                <button className='user-menu-item'>
                  <svg width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><circle cx='12' cy='8' r='5'/><path d='M20 21a8 8 0 1 0-16 0'/></svg>
                  Profile
                </button>
                <button className='user-menu-item'>
                  <svg width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><circle cx='12' cy='12' r='3'/><path d='M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14'/></svg>
                  Settings
                </button>
                <div className='user-menu-divider' />
                <button className='user-menu-item user-menu-item--danger'>
                  <svg width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><path d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'/><polyline points='16 17 21 12 16 7'/><line x1='21' y1='12' x2='9' y2='12'/></svg>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className='app-body'>
        <Sidebar page={page} onNavigate={(p) => { window.location.hash = p; setPage(p) }} />

        <div className='page-content'>
          <div className='page-heading'>
            <h2 className='page-heading-title'>{title}</h2>
            <p className='page-heading-sub'>{sub}</p>
          </div>

          {page === 'funnel' && (
            <>
              <Filters filters={filters} onChange={setFilters} />
              <StatCards data={funnelData} totalSessions={filtered.length} />
              <FunnelChart data={funnelData} />
              <FrictionHeatmap />
            </>
          )}

          {page === 'payments' && <PaymentJourney />}
          {page === 'auth'     && <AuthBreakdown />}
          {page === 'trends'   && <TrendView />}
        </div>
      </div>
    </div>
  )
}
