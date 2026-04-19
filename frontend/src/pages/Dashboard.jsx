import { useState, useEffect, useCallback } from 'react'
import { getBots } from '../api/client'
import { useAuth } from '../context/AuthContext'
import BotCard    from '../components/BotCard'
import LogViewer  from '../components/LogViewer'
import StatsPanel from '../components/StatsPanel'
import WarnManager from '../components/WarnManager'

const TABS = [
  { id: 'bots',  label: '🤖 Bots'     },
  { id: 'logs',  label: '📋 Live-Logs' },
  { id: 'stats', label: '📊 Stats'     },
  { id: 'warns', label: '⚠️ Warnungen' },
]

export default function Dashboard() {
  const { user, logout } = useAuth()
  const [tab,  setTab]   = useState('bots')
  const [bots, setBots]  = useState([])

  const fetchBots = useCallback(async () => {
    try {
      const { data } = await getBots()
      setBots(data)
    } catch {}
  }, [])

  useEffect(() => {
    fetchBots()
    const t = setInterval(fetchBots, 15_000)
    return () => clearInterval(t)
  }, [fetchBots])

  return (
    <div style={styles.layout}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarLogo}>
          <span style={styles.logoText}>TL</span>
          <span style={styles.logoSub}>Dashboard</span>
        </div>

        <nav style={styles.nav}>
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                ...styles.navBtn,
                background: tab === t.id ? 'var(--accent-glow)' : 'transparent',
                color:      tab === t.id ? 'var(--accent-hover)' : 'var(--text-secondary)',
                borderLeft: `3px solid ${tab === t.id ? 'var(--accent)' : 'transparent'}`,
              }}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div style={styles.sidebarFooter}>
          <div style={styles.userInfo}>
            <span style={styles.userEmail}>{user?.email}</span>
            <span className={`badge ${user?.role === 'admin' ? 'purple' : 'grey'}`}>
              {user?.role}
            </span>
          </div>
          <button
            className="secondary"
            style={{ width: '100%', marginTop: '10px', fontSize: '12px' }}
            onClick={logout}
          >
            Abmelden
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={styles.main}>
        <header style={styles.header}>
          <h1 style={styles.title}>
            {TABS.find((t) => t.id === tab)?.label}
          </h1>
          <div style={styles.onlineCount}>
            <span className="dot green" />
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              {bots.filter((b) => b.status === 'running').length} / {bots.length} Bots online
            </span>
          </div>
        </header>

        <div style={styles.content}>
          {/* Bots Tab */}
          {tab === 'bots' && (
            <div style={styles.botGrid}>
              {bots.map((bot) => (
                <BotCard key={bot.name} bot={bot} onRefresh={fetchBots} />
              ))}
            </div>
          )}

          {/* Logs Tab */}
          {tab === 'logs' && <LogViewer />}

          {/* Stats Tab */}
          {tab === 'stats' && <StatsPanel />}

          {/* Warns Tab */}
          {tab === 'warns' && <WarnManager />}
        </div>
      </main>
    </div>
  )
}

const styles = {
  layout: {
    display: 'flex',
    height: '100vh',
    overflow: 'hidden',
  },
  sidebar: {
    width: '220px',
    flexShrink: 0,
    background: 'var(--bg-surface)',
    borderRight: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    padding: '0',
  },
  sidebarLogo: {
    padding: '24px 20px 20px',
    borderBottom: '1px solid var(--border)',
  },
  logoText: {
    display: 'block',
    fontFamily: "'Rajdhani', sans-serif",
    fontSize: '22px',
    fontWeight: 700,
    letterSpacing: '3px',
    color: 'var(--accent-hover)',
  },
  logoSub: {
    display: 'block',
    fontSize: '10px',
    letterSpacing: '2px',
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
  },
  nav: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    padding: '12px 0',
    gap: '2px',
  },
  navBtn: {
    background: 'transparent',
    border: 'none',
    borderRadius: 0,
    textAlign: 'left',
    padding: '10px 20px',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all .15s',
  },
  sidebarFooter: {
    padding: '16px',
    borderTop: '1px solid var(--border)',
  },
  userInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  userEmail: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    padding: '20px 28px',
    borderBottom: '1px solid var(--border)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'var(--bg-surface)',
  },
  title: {
    fontSize: '18px',
    fontWeight: 700,
    fontFamily: "'Rajdhani', sans-serif",
    letterSpacing: '1px',
  },
  onlineCount: { display: 'flex', alignItems: 'center', gap: '8px' },
  content: {
    flex: 1,
    overflowY: 'auto',
    padding: '24px 28px',
  },
  botGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '16px',
  },
}
