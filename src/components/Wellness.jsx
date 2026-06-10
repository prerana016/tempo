import { useState } from 'react'
import { HEALTH_TIPS, WORKOUT_TIPS, FOOD_TIPS, TRAVEL_FACTS } from '../data'

const TABS = [
  ['health', 'Health', HEALTH_TIPS],
  ['workout', 'Workout', WORKOUT_TIPS],
  ['food', 'Food', FOOD_TIPS],
  ['travel', 'Travel facts', TRAVEL_FACTS],
]

export default function Wellness() {
  const [tab, setTab] = useState('health')
  const [, force] = useState(0)
  const [order, setOrder] = useState(null)

  const [, , items] = TABS.find(([id]) => id === tab)
  const list = order && order.tab === tab ? order.list : items

  const shuffle = () => {
    const shuffled = [...items].sort(() => Math.random() - 0.5)
    setOrder({ tab, list: shuffled })
    force((n) => n + 1)
  }

  return (
    <>
      <div className="eyebrow">Recharge</div>
      <h1 className="page-title">Wellness <em>&</em> wonder</h1>
      <p className="page-sub">Tips to take care of yourself, plus a little wanderlust.</p>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} className="well-tabs">
        <div className="seg">
          {TABS.map(([id, label]) => (
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
        <button className="btn ghost small" onClick={shuffle}>⤮ Shuffle</button>
      </div>

      <div className="well-grid">
        {list.map((text, i) => (
          <div className="card well-card" key={text}>
            <span className="w-num">{String(i + 1).padStart(2, '0')}</span>
            {text}
          </div>
        ))}
      </div>
    </>
  )
}
