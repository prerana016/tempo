import { useStored, todayKey } from '../hooks'
import { QUOTES, HEALTH_TIPS, WORKOUT_TIPS, FOOD_TIPS, TRAVEL_FACTS, dailyPick } from '../data'

export default function Today({ go, pomo }) {
  const [todos, setTodos] = useStored('todos', [])
  const [events] = useStored('events', [])
  const [habits, setHabits] = useStored('habits', [])

  const today = todayKey()
  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const dateLabel = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  const quote = dailyPick(QUOTES)
  const tips = [
    { label: 'Health tip', text: dailyPick(HEALTH_TIPS) },
    { label: 'Workout tip', text: dailyPick(WORKOUT_TIPS, 3) },
    { label: 'Food tip', text: dailyPick(FOOD_TIPS, 5) },
  ]
  const tip = tips[Math.floor((now.getDate()) % 3)]
  const fact = dailyPick(TRAVEL_FACTS)

  const openTodos = todos.filter((t) => !t.done)
  const dueToday = openTodos.filter((t) => t.due === today)
  const shown = [...dueToday, ...openTodos.filter((t) => t.due !== today)].slice(0, 6)
  const todayEvents = events.filter((e) => e.date === today).sort((a, b) => (a.time || '').localeCompare(b.time || ''))
  const pomosToday = pomo.sessions.filter((s) => s.d === today).length

  const toggleTodo = (id) =>
    setTodos(todos.map((t) => (t.id === id ? { ...t, done: !t.done, doneAt: !t.done ? Date.now() : null } : t)))

  const toggleHabit = (id) =>
    setHabits(
      habits.map((h) => {
        if (h.id !== id) return h
        const days = h.days.includes(today) ? h.days.filter((d) => d !== today) : [...h.days, today]
        return { ...h, days }
      })
    )

  return (
    <>
      <div className="eyebrow">{dateLabel}</div>
      <h1 className="page-title">
        {greeting}, <em>Prerana</em>
      </h1>
      <p className="page-sub">Here’s the shape of your day.</p>

      <div className="today-stat-row" style={{ marginBottom: 18 }}>
        <div className="today-stat"><div className="n">{openTodos.length}</div><div className="l">open todos</div></div>
        <div className="today-stat"><div className="n">{pomosToday}</div><div className="l">pomodoros today</div></div>
        <div className="today-stat"><div className="n">{todayEvents.length}</div><div className="l">events today</div></div>
      </div>

      <div className="today-grid">
        <div className="today-col">
          <div className="card">
            <h2 className="section-title">Up next</h2>
            {shown.length === 0 ? (
              <div className="empty"><span className="glyph">~</span>Nothing pending. Add a todo to get rolling.</div>
            ) : (
              shown.map((t) => (
                <div className="list-row" key={t.id}>
                  <button className={`check ${t.done ? 'on' : ''}`} onClick={() => toggleTodo(t.id)}>✓</button>
                  <div className="todo-text">{t.text}</div>
                  {t.due === today && <span className="tag red">today</span>}
                </div>
              ))
            )}
            <div style={{ marginTop: 12 }}>
              <button className="btn ghost small" onClick={() => go('todos')}>All todos →</button>
            </div>
          </div>

          <div className="card">
            <h2 className="section-title">Today’s schedule</h2>
            {todayEvents.length === 0 ? (
              <div className="empty"><span className="glyph">◷</span>No events today.</div>
            ) : (
              todayEvents.map((e) => (
                <div className="list-row" key={e.id}>
                  <span className="tag blue">{e.time || 'all day'}</span>
                  <div className="todo-text">{e.title}</div>
                </div>
              ))
            )}
            <div style={{ marginTop: 12 }}>
              <button className="btn ghost small" onClick={() => go('calendar')}>Open calendar →</button>
            </div>
          </div>

          {habits.length > 0 && (
            <div className="card">
              <h2 className="section-title">Today’s habits</h2>
              {habits.map((h) => (
                <div className="list-row" key={h.id}>
                  <button className={`check ${h.days.includes(today) ? 'on' : ''}`} onClick={() => toggleHabit(h.id)}>✓</button>
                  <div className="todo-text">{h.name}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="today-col">
          <div className="card quote-card">
            <div className="q-text">{quote.text}</div>
            <div className="q-by">— {quote.by}</div>
          </div>

          <div className="card tip-card">
            <div className="f-label">{tip.label}</div>
            <p>{tip.text}</p>
          </div>

          <div className="card fact-card">
            <div className="f-label">Travel fact of the day</div>
            <p>{fact}</p>
          </div>

          <div className="card" style={{ textAlign: 'center' }}>
            <h2 className="section-title">Ready to focus?</h2>
            <button className="btn accent" onClick={() => go('pomodoro')}>Start a pomodoro</button>
          </div>
        </div>
      </div>
    </>
  )
}
