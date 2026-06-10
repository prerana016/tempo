import { useStored, todayKey } from '../hooks'

function lastNDays(n) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (n - 1 - i))
    return d
  })
}

export default function Stats({ sessions }) {
  const [doneLog] = useStored('doneLog', [])
  const [habits] = useStored('habits', [])

  const week = lastNDays(7)
  const weekKeys = week.map((d) => todayKey(d))
  const today = todayKey()

  const focusByDay = weekKeys.map((k) => sessions.filter((s) => s.d === k).reduce((sum, s) => sum + s.m, 0))
  const maxFocus = Math.max(...focusByDay, 1)

  const pomosToday = sessions.filter((s) => s.d === today).length
  const pomosWeek = sessions.filter((s) => weekKeys.includes(s.d)).length
  const minutesWeek = focusByDay.reduce((a, b) => a + b, 0)
  const tasksWeek = doneLog.filter((l) => weekKeys.includes(l.d)).length

  const habitRate = (() => {
    if (habits.length === 0) return null
    const possible = habits.length * 7
    const hit = habits.reduce((sum, h) => sum + h.days.filter((d) => weekKeys.includes(d)).length, 0)
    return Math.round((hit / possible) * 100)
  })()

  return (
    <>
      <div className="eyebrow">Overview</div>
      <h1 className="page-title">Stats</h1>
      <p className="page-sub">Your last 7 days at a glance.</p>

      <div className="stats-grid">
        <div className="card stat-big"><div className="n">{pomosToday}</div><div className="l">pomodoros today</div></div>
        <div className="card stat-big"><div className="n">{pomosWeek}</div><div className="l">pomodoros this week</div></div>
        <div className="card stat-big"><div className="n">{Math.round(minutesWeek / 60 * 10) / 10}h</div><div className="l">focus time this week</div></div>
        <div className="card stat-big"><div className="n">{tasksWeek}</div><div className="l">tasks completed this week</div></div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <h2 className="section-title">Focus minutes — last 7 days</h2>
        <div className="bars">
          {focusByDay.map((min, i) => (
            <div className="bar-col" key={weekKeys[i]}>
              <div className="bar-val">{min > 0 ? min : ''}</div>
              <div className={`bar ${min === 0 ? 'zero' : ''}`} style={{ height: `${Math.max((min / maxFocus) * 100, 3)}%` }} />
              <div className="bar-lab">{week[i].toLocaleDateString('en-US', { weekday: 'short' })}</div>
            </div>
          ))}
        </div>
      </div>

      {habitRate !== null && (
        <div className="card">
          <h2 className="section-title">Habit completion this week</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div className="stat-big"><div className="n">{habitRate}%</div></div>
            <div style={{ flex: 1, height: 10, background: 'var(--paper-deep)', borderRadius: 99, overflow: 'hidden' }}>
              <div style={{ width: `${habitRate}%`, height: '100%', background: 'var(--green)', borderRadius: 99, transition: 'width 0.5s' }} />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
