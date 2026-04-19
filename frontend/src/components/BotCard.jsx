import { useState } from 'react'
import { botAction } from '../api/client'
import { useAuth } from '../context/AuthContext'

const STATUS_MAP = {
  running:    { label: 'Online',    cls: 'green',  dot: 'green'  },
  exited:     { label: 'Offline',   cls: 'red',    dot: 'red'    },
  restarting: { label: 'Neustart',  cls: 'orange', dot: 'orange' },
  not_found:  { label: 'Nicht gefunden', cls: 'grey', dot: 'red' },
}

function formatUptime(sec) {
  if (!sec) return '—'
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

export default function BotCard({ bot, onRefresh }) {
  const { user }       = useAuth()
  const isAdmin        = user?.role === 'admin'
  const [busy, setBusy] = useState(false)

  const status = STATUS_MAP[bot.status] || STATUS_MAP.not_found

  const doAction = async (action) => {
    setBusy(true)
    try {
      await botAction(bot.name, action)
      setTimeout(onRefresh, 1500)   // Kurz warten bis Docker Status updated
    } catch (e) {
      alert(e.response?.data?.detail || 'Fehler')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div style={styles.nameRow}>
          <span className={`dot ${status.dot}`} />
          <span style={styles.name}>{bot.name}</span>
        </div>
        <span className={`badge ${status.cls}`}>{status.label}</span>
      </div>

      <div style={styles.stats}>
        <Stat label="Uptime"     value={formatUptime(bot.uptime_seconds)} />
        <Stat label="Neustarts"  value={bot.restarts} />
        <Stat label="Container"  value={bot.container_id || '—'} mono />
      </div>

      {isAdmin && (
        <div style={styles.actions}>
          <button
            className="primary"
            onClick={() => doAction('restart')}
            disabled={busy || bot.status === 'not_found'}
          >
            ↺ Restart
          </button>
          {bot.status === 'running' ? (
            <button
              className="danger"
              onClick={() => doAction('stop')}
              disabled={busy}
            >
              ■ Stop
            </button>
          ) : (
            <button
              className="secondary"
              onClick={() => doAction('start')}
              disabled={busy || bot.status === 'not_found'}
            >
              ▶ Start
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, mono }) {
  return (
    <div style={statStyles.row}>
      <span style={statStyles.label}>{label}</span>
      <span style={{ ...statStyles.value, fontFamily: mono ? 'monospace' : 'inherit' }}>
        {value}
      </span>
    </div>
  )
}

const styles = {
  card: {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nameRow: { display: 'flex', alignItems: 'center', gap: '10px' },
  name: { fontWeight: 700, fontSize: '15px', fontFamily: "'Rajdhani', sans-serif", letterSpacing: '1px' },
  stats: { display: 'flex', flexDirection: 'column', gap: '6px' },
  actions: { display: 'flex', gap: '8px', marginTop: '4px' },
}
const statStyles = {
  row:   { display: 'flex', justifyContent: 'space-between', fontSize: '12px' },
  label: { color: 'var(--text-muted)' },
  value: { color: 'var(--text-secondary)', fontWeight: 500 },
}
