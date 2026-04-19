import { useEffect, useState } from 'react'
import { getWarns, getUserWarns, clearUserWarns } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function WarnManager() {
  const { user }    = useAuth()
  const isAdmin     = user?.role === 'admin'
  const [summaries, setSummaries] = useState([])
  const [detail,    setDetail]    = useState(null)   // { userId, entries }
  const [loading,   setLoading]   = useState(true)

  const fetchSummaries = async () => {
    try {
      const { data } = await getWarns()
      setSummaries(data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchSummaries() }, [])

  const openDetail = async (userId) => {
    try {
      const { data } = await getUserWarns(userId)
      setDetail({ userId, entries: data })
    } catch {}
  }

  const handleClear = async (userId) => {
    if (!confirm(`Alle Warnungen für User ${userId} löschen?`)) return
    await clearUserWarns(userId)
    setDetail(null)
    fetchSummaries()
  }

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Lade Warnungen…</div>

  // Detail-Ansicht
  if (detail) {
    return (
      <div style={styles.wrapper}>
        <div style={styles.detailHeader}>
          <button className="secondary" onClick={() => setDetail(null)}>← Zurück</button>
          <span style={{ fontWeight: 600 }}>User-ID: {detail.userId}</span>
          {isAdmin && (
            <button className="danger" onClick={() => handleClear(detail.userId)}>
              🗑 Alle löschen
            </button>
          )}
        </div>
        <table style={styles.table}>
          <thead>
            <tr>
              {['ID', 'Punkte', 'Grund', 'Datum'].map((h) => (
                <th key={h} style={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {detail.entries.map((e) => (
              <tr key={e.id} style={styles.tr}>
                <td style={styles.td}>{e.id}</td>
                <td style={{ ...styles.td, color: e.points > 0 ? 'var(--red)' : 'var(--green)', fontWeight: 600 }}>
                  {e.points > 0 ? `+${e.points}` : e.points}
                </td>
                <td style={styles.td}>{e.reason || '—'}</td>
                <td style={{ ...styles.td, color: 'var(--text-muted)', fontSize: '11px' }}>
                  {new Date(e.timestamp).toLocaleString('de-DE')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  // Übersicht
  return (
    <div style={styles.wrapper}>
      <table style={styles.table}>
        <thead>
          <tr>
            {['User-ID', 'Server-ID', 'Punkte', 'Einträge', ''].map((h) => (
              <th key={h} style={styles.th}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {summaries.length === 0 && (
            <tr><td colSpan={5} style={{ ...styles.td, color: 'var(--text-muted)', textAlign: 'center' }}>Keine Warnungen vorhanden</td></tr>
          )}
          {summaries.map((s) => (
            <tr key={`${s.user_id}-${s.guild_id}`} style={styles.tr}>
              <td style={{ ...styles.td, fontFamily: 'monospace' }}>{s.user_id}</td>
              <td style={{ ...styles.td, fontFamily: 'monospace', color: 'var(--text-muted)' }}>{s.guild_id}</td>
              <td style={{ ...styles.td, fontWeight: 700, color: s.total_points >= 10 ? 'var(--red)' : s.total_points >= 5 ? 'var(--orange)' : 'var(--text-primary)' }}>
                {s.total_points}
              </td>
              <td style={{ ...styles.td, color: 'var(--text-muted)' }}>{s.entry_count}</td>
              <td style={styles.td}>
                <button
                  className="secondary"
                  style={{ padding: '4px 12px', fontSize: '11px' }}
                  onClick={() => openDetail(s.user_id)}
                >
                  Details
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const styles = {
  wrapper: { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' },
  detailHeader: { display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elevated)' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '10px 16px', textAlign: 'left', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.4px', color: 'var(--text-muted)', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' },
  tr: { borderBottom: '1px solid var(--border)', transition: 'background .1s' },
  td: { padding: '10px 16px', fontSize: '13px' },
}
