import { useState } from 'react'
import { useStored, todayKey, uid } from '../hooks'

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function monthGrid(year, month) {
  const first = new Date(year, month, 1)
  // Monday-first offset
  const lead = (first.getDay() + 6) % 7
  const start = new Date(year, month, 1 - lead)
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return d
  })
}

export default function CalendarView() {
  const now = new Date()
  const [events, setEvents] = useStored('events', [])
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [modal, setModal] = useState(null) // {date}
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('')

  const days = monthGrid(year, month)
  const today = todayKey()
  const monthLabel = new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  const move = (delta) => {
    const d = new Date(year, month + delta)
    setYear(d.getFullYear())
    setMonth(d.getMonth())
  }

  const addEvent = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setEvents([...events, { id: uid(), date: modal.date, title: title.trim(), time }])
    setTitle('')
    setTime('')
  }

  const dayEvents = modal ? events.filter((ev) => ev.date === modal.date).sort((a, b) => (a.time || '').localeCompare(b.time || '')) : []

  return (
    <>
      <div className="eyebrow">Plan</div>
      <h1 className="page-title">Calendar</h1>
      <p className="page-sub">Click any day to view or add events.</p>

      <div className="cal-head">
        <div className="cal-title">{monthLabel}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn ghost small" onClick={() => move(-1)}>← Prev</button>
          <button className="btn ghost small" onClick={() => { setYear(now.getFullYear()); setMonth(now.getMonth()) }}>Today</button>
          <button className="btn ghost small" onClick={() => move(1)}>Next →</button>
        </div>
      </div>

      <div className="cal-grid">
        {DOW.map((d) => <div className="cal-dow" key={d}>{d}</div>)}
        {days.map((d) => {
          const key = todayKey(d)
          const evs = events.filter((e) => e.date === key)
          const other = d.getMonth() !== month
          return (
            <div
              key={key}
              className={`cal-day ${other ? 'other' : ''} ${key === today ? 'today-cell' : ''}`}
              onClick={() => setModal({ date: key })}
            >
              <div className="d-num">{d.getDate()}</div>
              {evs.slice(0, 3).map((e) => <div className="cal-ev" key={e.id}>{e.time ? e.time + ' · ' : ''}{e.title}</div>)}
              {evs.length > 3 && <div className="cal-ev" style={{ background: 'var(--paper-deep)', color: 'var(--muted)' }}>+{evs.length - 3} more</div>}
            </div>
          )
        })}
      </div>

      {modal && (
        <div className="modal-back" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{new Date(modal.date + 'T00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</h3>

            {dayEvents.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                {dayEvents.map((e) => (
                  <div className="list-row" key={e.id}>
                    <span className="tag blue">{e.time || 'all day'}</span>
                    <div className="todo-text">{e.title}</div>
                    <button className="icon-btn danger" onClick={() => setEvents(events.filter((x) => x.id !== e.id))}>×</button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={addEvent}>
              <div className="form-row">
                <label>Event</label>
                <input className="field" autoFocus placeholder="e.g. Dentist appointment" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="form-row">
                <label>Time (optional)</label>
                <input className="field" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn ghost" onClick={() => setModal(null)}>Close</button>
                <button type="submit" className="btn accent">Add event</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
