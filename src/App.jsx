import { useState } from 'react'
import { usePomodoro } from './hooks'
import Today from './components/Today.jsx'
import Todos from './components/Todos.jsx'
import Kanban from './components/Kanban.jsx'
import CalendarView from './components/Calendar.jsx'
import Pomodoro from './components/Pomodoro.jsx'
import Habits from './components/Habits.jsx'
import Notes from './components/Notes.jsx'
import Stats from './components/Stats.jsx'
import Games from './components/Games.jsx'
import Wellness from './components/Wellness.jsx'

const I = {
  today: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>,
  todos: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>,
  kanban: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="5" height="7" rx="1"/></svg>,
  calendar: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>,
  pomodoro: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>,
  habits: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><path d="M22 4L12 14l-3-3"/></svg>,
  notes: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>,
  stats: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>,
  games: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/><rect x="2" y="6" width="20" height="12" rx="5"/></svg>,
  wellness: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l8.8 8.9 8.8-8.9a5.5 5.5 0 000-7.8z"/></svg>,
}

const NAV = [
  { section: 'Overview', items: [['today', 'Today', I.today], ['stats', 'Stats', I.stats]] },
  { section: 'Plan', items: [['todos', 'Todos', I.todos], ['kanban', 'Kanban', I.kanban], ['calendar', 'Calendar', I.calendar]] },
  { section: 'Focus', items: [['pomodoro', 'Pomodoro', I.pomodoro], ['habits', 'Habits', I.habits], ['notes', 'Notes', I.notes]] },
  { section: 'Recharge', items: [['games', 'Break games', I.games], ['wellness', 'Wellness', I.wellness]] },
]

function exportData() {
  const data = {}
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k.startsWith('lifesync.')) {
      try { data[k] = JSON.parse(localStorage.getItem(k)) } catch { data[k] = localStorage.getItem(k) }
    }
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `lifesync-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

function importData() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,application/json'
  input.onchange = async () => {
    const file = input.files[0]
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      // accept current backups and ones from the app's old name (tempo.*)
      const keys = Object.keys(data).filter((k) => k.startsWith('lifesync.') || k.startsWith('tempo.'))
      if (keys.length === 0) {
        alert('That doesn’t look like a LifeSync backup file.')
        return
      }
      if (!confirm(`Restore ${keys.length} data sections from this backup? Your current data will be replaced.`)) return
      keys.forEach((k) => {
        const nk = k.startsWith('tempo.') ? 'lifesync.' + k.slice('tempo.'.length) : k
        localStorage.setItem(nk, JSON.stringify(data[k]))
      })
      location.reload()
    } catch {
      alert('Could not read that file — is it a LifeSync backup?')
    }
  }
  input.click()
}

export default function App() {
  const [view, setView] = useState('today')
  const pomo = usePomodoro()

  const mm = String(Math.floor(pomo.secondsLeft / 60)).padStart(2, '0')
  const ss = String(pomo.secondsLeft % 60).padStart(2, '0')

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-mark" />
          <div className="logo-name">LifeSync</div>
        </div>

        {NAV.map(({ section, items }) => (
          <div key={section}>
            <div className="nav-section">{section}</div>
            {items.map(([id, label, icon]) => (
              <button key={id} className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => setView(id)}>
                {icon}
                <span>{label}</span>
              </button>
            ))}
          </div>
        ))}

        <div className="sidebar-foot">
          {pomo.running && view !== 'pomodoro' && (
            <button className="mini-timer" onClick={() => setView('pomodoro')}>
              <div className="dot" />
              <strong>{mm}:{ss}</strong>
              <span>{pomo.mode === 'focus' ? 'focus' : 'break'}</span>
            </button>
          )}
          <button className="export-btn" onClick={exportData}>↓ Export data</button>
          <button className="export-btn" onClick={importData}>↑ Import data</button>
        </div>
      </aside>

      <main className="main">
        <div className="view" key={view}>
          {view === 'today' && <Today go={setView} pomo={pomo} />}
          {view === 'todos' && <Todos />}
          {view === 'kanban' && <Kanban />}
          {view === 'calendar' && <CalendarView />}
          {view === 'pomodoro' && <Pomodoro pomo={pomo} />}
          {view === 'habits' && <Habits />}
          {view === 'notes' && <Notes />}
          {view === 'stats' && <Stats sessions={pomo.sessions} />}
          {view === 'games' && <Games />}
          {view === 'wellness' && <Wellness />}
        </div>
      </main>
    </div>
  )
}
