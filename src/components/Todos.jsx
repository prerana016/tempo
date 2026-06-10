import { useState } from 'react'
import { useStored, todayKey, uid } from '../hooks'

const QUADRANTS = [
  { key: 'do', title: 'Do first', hint: 'Urgent & important', urgent: true, important: true },
  { key: 'schedule', title: 'Schedule', hint: 'Important, not urgent', urgent: false, important: true },
  { key: 'delegate', title: 'Delegate', hint: 'Urgent, not important', urgent: true, important: false },
  { key: 'eliminate', title: 'Eliminate', hint: 'Neither — reconsider these', urgent: false, important: false },
]

function TodoRow({ t, toggle, remove, setFlag }) {
  const today = todayKey()
  const overdue = t.due && t.due < today && !t.done
  return (
    <div className={`todo-row ${t.done ? 'done' : ''}`}>
      <button className={`check ${t.done ? 'on' : ''}`} onClick={() => toggle(t.id)}>✓</button>
      <div className="todo-text">{t.text}</div>
      {t.due && (
        <span className={`todo-due ${overdue ? 'overdue' : ''}`}>
          {overdue ? 'overdue · ' : ''}{t.due === today ? 'today' : t.due.slice(5)}
        </span>
      )}
      <button
        className="icon-btn"
        title="Toggle urgent"
        style={t.urgent ? { color: 'var(--accent-deep)' } : {}}
        onClick={() => setFlag(t.id, 'urgent')}
      >!</button>
      <button
        className="icon-btn"
        title="Toggle important"
        style={t.important ? { color: 'var(--gold)' } : {}}
        onClick={() => setFlag(t.id, 'important')}
      >★</button>
      <button className="icon-btn danger" title="Delete" onClick={() => remove(t.id)}>×</button>
    </div>
  )
}

export default function Todos() {
  const [todos, setTodos] = useStored('todos', [])
  const [doneLog, setDoneLog] = useStored('doneLog', [])
  const [text, setText] = useState('')
  const [due, setDue] = useState('')
  const [mode, setMode] = useState('list')

  const add = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    setTodos([{ id: uid(), text: text.trim(), due: due || null, done: false, urgent: false, important: false }, ...todos])
    setText('')
    setDue('')
  }

  const toggle = (id) => {
    setTodos(
      todos.map((t) => {
        if (t.id !== id) return t
        const done = !t.done
        if (done) setDoneLog((l) => [...l, { d: todayKey(), t: Date.now() }])
        return { ...t, done }
      })
    )
  }

  const remove = (id) => setTodos(todos.filter((t) => t.id !== id))
  const setFlag = (id, flag) => setTodos(todos.map((t) => (t.id === id ? { ...t, [flag]: !t[flag] } : t)))
  const clearDone = () => setTodos(todos.filter((t) => !t.done))

  const open = todos.filter((t) => !t.done)
  const done = todos.filter((t) => t.done)
  const props = { toggle, remove, setFlag }

  return (
    <>
      <div className="eyebrow">Plan</div>
      <h1 className="page-title">Todos</h1>
      <p className="page-sub">Mark tasks <strong>!</strong> urgent or <strong>★</strong> important to place them on the matrix.</p>

      <form className="todo-add" onSubmit={add}>
        <input className="field" placeholder="What needs doing?" value={text} onChange={(e) => setText(e.target.value)} />
        <input className="field" type="date" style={{ width: 160 }} value={due} onChange={(e) => setDue(e.target.value)} />
        <button className="btn accent" type="submit">Add</button>
      </form>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div className="seg">
          <button className={mode === 'list' ? 'on' : ''} onClick={() => setMode('list')}>List</button>
          <button className={mode === 'matrix' ? 'on' : ''} onClick={() => setMode('matrix')}>Matrix</button>
        </div>
        {done.length > 0 && <button className="btn ghost small" onClick={clearDone}>Clear {done.length} completed</button>}
      </div>

      {mode === 'list' ? (
        <div className="card">
          {todos.length === 0 ? (
            <div className="empty"><span className="glyph">✓</span>An empty list is a fresh start.</div>
          ) : (
            <>
              {open.map((t) => <TodoRow key={t.id} t={t} {...props} />)}
              {done.map((t) => <TodoRow key={t.id} t={t} {...props} />)}
            </>
          )}
        </div>
      ) : (
        <div className="matrix">
          {QUADRANTS.map((q) => {
            const items = open.filter((t) => !!t.urgent === q.urgent && !!t.important === q.important)
            return (
              <div className="card matrix-cell" key={q.key}>
                <h3>{q.title}</h3>
                <div className="m-hint">{q.hint}</div>
                {items.length === 0 ? (
                  <div className="empty" style={{ padding: '14px 0' }}>—</div>
                ) : (
                  items.map((t) => <TodoRow key={t.id} t={t} {...props} />)
                )}
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
