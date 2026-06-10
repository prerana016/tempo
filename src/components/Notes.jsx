import { useState } from 'react'
import { useStored, uid } from '../hooks'

export default function Notes() {
  const [notes, setNotes] = useStored('notes', [])
  const [todos, setTodos] = useStored('todos', [])
  const [draft, setDraft] = useState('')

  const add = () => {
    if (!draft.trim()) return
    setNotes([{ id: uid(), text: draft.trim(), at: Date.now() }, ...notes])
    setDraft('')
  }

  const promote = (n) => {
    setTodos([{ id: uid(), text: n.text.split('\n')[0].slice(0, 120), due: null, done: false, urgent: false, important: false }, ...todos])
    setNotes(notes.filter((x) => x.id !== n.id))
  }

  return (
    <>
      <div className="eyebrow">Focus</div>
      <h1 className="page-title">Notes</h1>
      <p className="page-sub">A scratchpad for stray thoughts. Promote a note to a todo when it becomes real.</p>

      <div className="card" style={{ marginBottom: 4 }}>
        <textarea
          className="field"
          rows={3}
          placeholder="Brain dump… (⌘/Ctrl + Enter to save)"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) add() }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
          <button className="btn accent small" onClick={add}>Save note</button>
        </div>
      </div>

      {notes.length === 0 ? (
        <div className="empty"><span className="glyph">✎</span>Nothing captured yet.</div>
      ) : (
        <div className="notes-grid">
          {notes.map((n) => (
            <div className="card note-card" key={n.id}>
              <p>{n.text}</p>
              <div className="n-date">{new Date(n.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</div>
              <div className="n-actions">
                <button className="btn ghost small" onClick={() => promote(n)}>→ Make todo</button>
                <button className="icon-btn danger" onClick={() => setNotes(notes.filter((x) => x.id !== n.id))}>×</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
