import { useState } from 'react'
import { useStored, uid } from '../hooks'

const COLS = [
  { id: 'backlog', title: 'Backlog' },
  { id: 'todo', title: 'To Do' },
  { id: 'doing', title: 'In Progress' },
  { id: 'done', title: 'Done' },
]

export default function Kanban() {
  const [cards, setCards] = useStored('kanban', [])
  const [dragId, setDragId] = useState(null)
  const [overCol, setOverCol] = useState(null)
  const [adding, setAdding] = useState(null)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState(null)

  const addCard = (col) => {
    if (!draft.trim()) { setAdding(null); setDraft(''); return }
    setCards([...cards, { id: uid(), col, text: draft.trim() }])
    setDraft('')
    setAdding(null)
  }

  const saveEdit = (id) => {
    if (draft.trim()) setCards(cards.map((c) => (c.id === id ? { ...c, text: draft.trim() } : c)))
    setEditing(null)
    setDraft('')
  }

  const drop = (col) => {
    if (dragId) setCards(cards.map((c) => (c.id === dragId ? { ...c, col } : c)))
    setDragId(null)
    setOverCol(null)
  }

  return (
    <>
      <div className="eyebrow">Plan</div>
      <h1 className="page-title">Kanban</h1>
      <p className="page-sub">Drag cards between columns to track progress.</p>

      <div className="kanban">
        {COLS.map((col) => {
          const colCards = cards.filter((c) => c.col === col.id)
          return (
            <div
              key={col.id}
              className={`kan-col ${overCol === col.id ? 'drag-over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setOverCol(col.id) }}
              onDragLeave={() => setOverCol(null)}
              onDrop={() => drop(col.id)}
            >
              <div className="kan-col-head">
                <h3>{col.title}</h3>
                <span className="kan-count">{colCards.length}</span>
              </div>

              {colCards.map((c) => (
                <div
                  key={c.id}
                  className={`kan-card ${dragId === c.id ? 'dragging' : ''}`}
                  draggable={editing !== c.id}
                  onDragStart={() => setDragId(c.id)}
                  onDragEnd={() => { setDragId(null); setOverCol(null) }}
                >
                  {editing === c.id ? (
                    <input
                      className="field"
                      autoFocus
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onBlur={() => saveEdit(c.id)}
                      onKeyDown={(e) => e.key === 'Enter' && saveEdit(c.id)}
                    />
                  ) : (
                    <>
                      {c.text}
                      <div className="kc-actions">
                        <button className="icon-btn" title="Edit" onClick={() => { setEditing(c.id); setDraft(c.text) }}>✎</button>
                        <button className="icon-btn danger" title="Delete" onClick={() => setCards(cards.filter((x) => x.id !== c.id))}>×</button>
                      </div>
                    </>
                  )}
                </div>
              ))}

              {adding === col.id ? (
                <input
                  className="field"
                  autoFocus
                  placeholder="Card title…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => addCard(col.id)}
                  onKeyDown={(e) => e.key === 'Enter' && addCard(col.id)}
                />
              ) : (
                <button className="kan-add" onClick={() => { setAdding(col.id); setEditing(null); setDraft('') }}>+ Add card</button>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
