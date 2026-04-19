import { useState, useEffect, useRef } from 'react'
import { createLogSocket } from '../api/client'

const BOTS = ['tl-hub', 'tl-shop', 'veigars-smp']

export default function LogViewer() {
  const [selectedBot, setSelectedBot] = useState('tl-hub')
  const [lines,       setLines]       = useState([])
  const [connected,   setConnected]   = useState(false)
  const bottomRef = useRef(null)
  const wsRef     = useRef(null)

  useEffect(() => {
    // Alte Verbindung schließen
    if (wsRef.current) wsRef.current.close()
    setLines([])
    setConnected(false)

    const ws = createLogSocket(selectedBot, (line) => {
      setLines((prev) => [...prev.slice(-500), line])   // Max 500 Zeilen
    })
    ws.onopen  = () => setConnected(true)
    ws.onclose = () => setConnected(false)
    wsRef.current = ws

    return () => ws.close()
  }, [selectedBot])

  // Auto-scroll ans Ende
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [lines])

  const colorize = (line) => {
    if (line.includes('ERROR') || line.includes('❌')) return '#e74c3c'
    if (line.includes('WARNING') || line.includes('⚠️')) return '#e67e22'
    if (line.includes('INFO') || line.includes('✅'))    return '#2ecc71'
    return 'var(--text-secondary)'
  }

  return (
    <div style={styles.wrapper}>
      {/* Toolbar */}
      <div style={styles.toolbar}>
        <div style={styles.tabs}>
          {BOTS.map((b) => (
            <button
              key={b}
              className={selectedBot === b ? 'primary' : 'secondary'}
              style={{ padding: '5px 14px', fontSize: '12px' }}
              onClick={() => setSelectedBot(b)}
            >
              {b}
            </button>
          ))}
        </div>
        <span className={`badge ${connected ? 'green' : 'red'}`}>
          <span className={`dot ${connected ? 'green' : 'red'}`} />
          {connected ? 'Live' : 'Getrennt'}
        </span>
      </div>

      {/* Log Output */}
      <div style={styles.terminal}>
        {lines.length === 0 && (
          <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
            Warte auf Log-Einträge…
          </span>
        )}
        {lines.map((line, i) => (
          <div key={i} style={{ color: colorize(line), lineHeight: '1.5' }}>
            {line}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}

const styles = {
  wrapper: {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    overflow: 'hidden',
  },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    borderBottom: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
  },
  tabs: { display: 'flex', gap: '6px' },
  terminal: {
    fontFamily: "'Courier New', monospace",
    fontSize: '12px',
    padding: '14px 16px',
    height: '340px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
  },
}
