import { useState } from 'react'
import { useStored, todayKey, uid } from '../hooks'

function lastNDays(n) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (n - 1 - i))
    return d
  })
}

function streakOf(days) {
  const set = new Set(days)
  let streak = 0
  const d = new Date()
  // today doesn't break the streak if not yet checked
  if (!set.has(todayKey(d))) d.setDate(d.getDate() - 1)
  while (set.has(todayKey(d))) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  return streak
}

export default function Habits() {
  const [habits, setHabits] = useStored('habits', [])
  const [name, setName] = useState('')
  const week = lastNDays(7)
  const today = todayKey()

  const add = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setHabits([...habits, { id: uid(), name: name.trim(), days: [] }])
    setName('')
  }

  const toggle = (id, key) =>
    setHabits(
      habits.map((h) => {
        if (h.id !== id) return h
        const days = h.days.includes(key) ? h.days.filter((d) => d !== key) : [...h.days, key]
        return { ...h, days }
      })
    )

  const remove = (id) => setHabits(habits.filter((h) => h.id !== id))

  return (
    <>
      <div className="eyebrow">Focus</div>
      <h1 className="page-title">Habits</h1>
      <p className="page-sub">Tap a day to mark it done. Keep the chain alive.</p>

      <form className="todo-add" onSubmit={add}>
        <input className="field" placeholder="New habit — e.g. Drink 8 glasses of water" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn accent" type="submit">Add habit</button>
      </form>

      <div className="card">
        {habits.length === 0 ? (
          <div className="empty"><span className="glyph">∞</span>No habits yet. Start small — one tiny daily habit.</div>
        ) : (
          habits.map((h) => {
            const streak = streakOf(h.days)
            return (
              <div className="habit-row" key={h.id}>
                <div className="habit-name">
                  {h.name}
                  <span className="streak">
                    {streak > 0 ? <><strong>{streak} day{streak === 1 ? '' : 's'}</strong> streak 🔥</> : 'No streak yet'}
                    {' · '}{h.days.length} total
                  </span>
                </div>
                <div className="habit-days">
                  {week.map((d) => {
                    const key = todayKey(d)
                    return (
                      <button
                        key={key}
                        className={`day-pip ${h.days.includes(key) ? 'hit' : ''} ${key === today ? 'today-pip' : ''}`}
                        title={key}
                        onClick={() => toggle(h.id, key)}
                      >
                        {'MTWTFSS'[(d.getDay() + 6) % 7]}
                      </button>
                    )
                  })}
                </div>
                <button className="icon-btn danger" onClick={() => remove(h.id)}>×</button>
              </div>
            )
          })
        )}
      </div>
    </>
  )
}
