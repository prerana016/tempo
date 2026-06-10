import { useRef, useEffect, useState } from 'react'
import { Ambient, todayKey } from '../hooks'

const MODES = [
  ['focus', 'Focus'],
  ['short', 'Short break'],
  ['long', 'Long break'],
]

const AMBIENTS = [
  ['rain', 'Rain'],
  ['brown', 'Deep hum'],
  ['white', 'Soft static'],
]

export default function Pomodoro({ pomo }) {
  const { settings, setSettings, mode, secondsLeft, running, start, pause, reset, switchMode, nudge, sessions } = pomo
  const ambientRef = useRef(null)
  const [ambient, setAmbient] = useState(null)

  useEffect(() => {
    if (!ambientRef.current) ambientRef.current = new Ambient()
    return () => ambientRef.current?.stop()
  }, [])

  const toggleAmbient = (kind) => {
    if (ambient === kind) {
      ambientRef.current.stop()
      setAmbient(null)
    } else {
      ambientRef.current.start(kind)
      setAmbient(kind)
    }
  }

  const total = { focus: settings.focus, short: settings.short, long: settings.long }[mode] * 60
  const progress = total > 0 ? 1 - secondsLeft / total : 0
  const R = 130
  const C = 2 * Math.PI * R
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')
  const pomosToday = sessions.filter((s) => s.d === todayKey()).length
  const isFocus = mode === 'focus'

  const setNum = (key) => (e) => {
    const v = Math.max(1, Math.min(120, Number(e.target.value) || 1))
    setSettings({ ...settings, [key]: v })
  }

  return (
    <>
      <div className="eyebrow">Focus</div>
      <h1 className="page-title">Pomodoro</h1>
      <p className="page-sub">{pomosToday} focus session{pomosToday === 1 ? '' : 's'} completed today.</p>

      <div className="pomo-wrap">
        <div className={`card pomo-stage ${isFocus ? 'focus-mode' : ''}`}>
          <div className="seg">
            {MODES.map(([id, label]) => (
              <button key={id} className={mode === id ? 'on' : ''} onClick={() => switchMode(id)}>{label}</button>
            ))}
          </div>

          <div className="pomo-ring">
            <svg width="280" height="280" viewBox="0 0 280 280">
              <circle cx="140" cy="140" r={R} fill="none" stroke={isFocus ? 'rgba(250,248,244,0.15)' : 'var(--line)'} strokeWidth="7" />
              <circle
                cx="140" cy="140" r={R} fill="none"
                stroke={isFocus ? 'var(--accent)' : 'var(--green)'}
                strokeWidth="7" strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - progress)}
                style={{ transition: 'stroke-dashoffset 0.4s linear' }}
              />
            </svg>
            <div className="pomo-time">
              <div className="t">{mm}:{ss}</div>
              <div className="m">{isFocus ? 'Focus' : mode === 'short' ? 'Short break' : 'Long break'}</div>
            </div>
          </div>

          <div className="pomo-controls">
            {running ? (
              <button className="btn ghost" onClick={pause}>Pause</button>
            ) : (
              <button className="btn accent" onClick={start}>{secondsLeft < total ? 'Resume' : 'Start'}</button>
            )}
            <button className="btn ghost" onClick={reset}>Reset</button>
          </div>

          {nudge && !isFocus && <div className="nudge">☼ {nudge}</div>}
        </div>

        <div className="pomo-side">
          <div className="card">
            <h2 className="section-title">Ambient sound</h2>
            <div className="ambient-row">
              {AMBIENTS.map(([id, label]) => (
                <button key={id} className={`ambient-btn ${ambient === id ? 'on' : ''}`} onClick={() => toggleAmbient(id)}>
                  {ambient === id ? '◉ ' : ''}{label}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="section-title">Settings</h2>
            <div className="setting-row">
              <span>Focus length (min)</span>
              <input type="number" value={settings.focus} onChange={setNum('focus')} />
            </div>
            <div className="setting-row">
              <span>Short break (min)</span>
              <input type="number" value={settings.short} onChange={setNum('short')} />
            </div>
            <div className="setting-row">
              <span>Long break (min)</span>
              <input type="number" value={settings.long} onChange={setNum('long')} />
            </div>
            <div className="setting-row">
              <span>Sessions before long break</span>
              <input type="number" value={settings.rounds} onChange={setNum('rounds')} />
            </div>
            <div className="setting-row">
              <span>Chime sound</span>
              <button className={`toggle ${settings.sound ? 'on' : ''}`} onClick={() => setSettings({ ...settings, sound: !settings.sound })} />
            </div>
            <div className="setting-row">
              <span>Browser notifications</span>
              <button className={`toggle ${settings.notifications ? 'on' : ''}`} onClick={() => setSettings({ ...settings, notifications: !settings.notifications })} />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
