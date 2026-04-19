import { useEffect, useState } from 'react'
import { getStats } from '../api/client'

export default function StatsPanel() {
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  const fetch = async () => {
    try {
      const { data } = await getStats()
      setStats(data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => {
    fetch()
    const t = setInterval(fetch, 30_000)   // alle 30s aktualisieren
    return () => clearInterval(t)
  }, [])

  if (loading) return <div style={styles.loading}>Lade Stats…</div>
  if (!stats)  return null

  const totalGuilds = stats.bots.reduce((s, b) => s + b.guild_count, 0)
  const totalUsers  = stats.bots.reduce((s, b) => s + b.user_count, 0)

  return (
    <div style={styles.grid}>
      <StatCard label="Server insgesamt"   value={totalGuilds}          icon="🏠" />
      <StatCard label="User insgesamt"     value={totalUsers}           icon="👥" />
      <StatCard label="Aktive Verwarnungen" value={stats.total_warns_in_db} icon="⚠️" />
      <StatCard label="Dashboard-User"     value={stats.total_users_in_db} icon="🔑" />

      {stats.bots.map((bot) => (
        <BotStatCard key={bot.name} bot={bot} />
      ))}
    </div>
  )
}

function StatCard({ label, value, icon }) {
  return (
    <div style={styles.card}>
      <span style={styles.icon}>{icon}</span>
      <span style={styles.value}>{value ?? '—'}</span>
      <span style={styles.label}>{label}</span>
    </div>
  )
}

function BotStatCard({ bot }) {
  return (
    <div style={{ ...styles.card, background: 'var(--bg-elevated)' }}>
      <span style={styles.icon}>🤖</span>
      <span style={styles.value}>{bot.guild_count}</span>
      <span style={styles.label}>{bot.name} – Server</span>
      {bot.last_updated && (
        <span style={styles.updated}>
          Update: {new Date(bot.last_updated).toLocaleTimeString('de-DE')}
        </span>
      )}
    </div>
  )
}

const styles = {
  loading: { color: 'var(--text-muted)', fontSize: '13px' },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
    gap: '12px',
  },
  card: {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  icon:    { fontSize: '20px' },
  value:   { fontSize: '26px', fontWeight: 700, color: 'var(--text-primary)' },
  label:   { fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.4px' },
  updated: { fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' },
}
