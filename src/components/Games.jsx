import { useRef, useEffect, useState, useCallback, useMemo } from 'react'
import { useStored, playChime } from '../hooks'
import { WORD_CATEGORIES } from '../data'

/* ———— Snake (Google-doodle style) ———— */

const GRID = 17
const CELL = 24
const SIZE = GRID * CELL

const BOARD_A = '#aad751'
const BOARD_B = '#a2d149'
const FRAME = '#578a34'
const SNAKE_BLUE = '#4878f0'
const APPLE_RED = '#e7471d'

const DIRS = {
  ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 }, s: { x: 0, y: 1 }, a: { x: -1, y: 0 }, d: { x: 1, y: 0 },
}

let popCtx = null
function eatPop() {
  try {
    if (!popCtx) popCtx = new (window.AudioContext || window.webkitAudioContext)()
    if (popCtx.state === 'suspended') popCtx.resume()
    const osc = popCtx.createOscillator()
    const gain = popCtx.createGain()
    osc.type = 'triangle'
    const t = popCtx.currentTime
    osc.frequency.setValueAtTime(660, t)
    osc.frequency.exponentialRampToValueAtTime(1100, t + 0.08)
    gain.gain.setValueAtTime(0.18, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12)
    osc.connect(gain).connect(popCtx.destination)
    osc.start(t)
    osc.stop(t + 0.13)
  } catch { /* audio unavailable */ }
}

function SnakeGame() {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const phaseRef = useRef('idle')
  const [score, setScore] = useState(0)
  const [high, setHigh] = useStored('snakeHigh', 0)
  const [phase, setPhase] = useState('idle') // idle | countdown | playing | paused | over
  const [count, setCount] = useState(3)
  const [newBest, setNewBest] = useState(false)
  phaseRef.current = phase

  const newFood = (snake) => {
    let f
    do {
      f = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) }
    } while (snake.some((s) => s.x === f.x && s.y === f.y))
    return f
  }

  /* draw with interpolation factor t (0 = just moved, 1 = fully arrived) */
  const draw = useCallback((t) => {
    const canvas = canvasRef.current
    const st = stateRef.current
    if (!canvas || !st) return
    const ctx = canvas.getContext('2d')

    // grass checkerboard
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? BOARD_A : BOARD_B
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL)
      }
    }

    // apple
    const fx = st.food.x * CELL + CELL / 2
    const fy = st.food.y * CELL + CELL / 2
    ctx.fillStyle = APPLE_RED
    ctx.beginPath()
    ctx.arc(fx, fy + 1, CELL / 2.35, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#6d4423'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(fx, fy - CELL / 2.6)
    ctx.quadraticCurveTo(fx + 2, fy - CELL / 2, fx + 4, fy - CELL / 1.7)
    ctx.stroke()
    ctx.fillStyle = '#4caf50'
    ctx.beginPath()
    ctx.ellipse(fx + 7, fy - CELL / 2.1, 5, 2.6, -0.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.beginPath()
    ctx.arc(fx - 4, fy - 3, 2.6, 0, Math.PI * 2)
    ctx.fill()

    // interpolated snake points (in pixels)
    const pts = st.snake.map((c, i) => {
      const p = st.prev[i] || st.prev[st.prev.length - 1] || c
      const dx = c.x - p.x
      const dy = c.y - p.y
      // wrapped across the edge — don't glide across the whole board
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        return { x: c.x * CELL + CELL / 2, y: c.y * CELL + CELL / 2 }
      }
      return { x: (p.x + dx * t) * CELL + CELL / 2, y: (p.y + dy * t) * CELL + CELL / 2 }
    })

    // continuous rounded body, broken into chunks at wrap jumps
    ctx.strokeStyle = SNAKE_BLUE
    ctx.lineWidth = CELL * 0.78
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    let chunk = [pts[0]]
    const chunks = []
    for (let i = 1; i < pts.length; i++) {
      const d = Math.abs(pts[i].x - pts[i - 1].x) + Math.abs(pts[i].y - pts[i - 1].y)
      if (d > CELL * 1.6) {
        chunks.push(chunk)
        chunk = []
      }
      chunk.push(pts[i])
    }
    chunks.push(chunk)
    chunks.forEach((ch) => {
      if (ch.length === 0) return
      ctx.beginPath()
      ctx.moveTo(ch[0].x, ch[0].y)
      if (ch.length === 1) ctx.lineTo(ch[0].x + 0.1, ch[0].y)
      else ch.forEach((p) => ctx.lineTo(p.x, p.y))
      ctx.stroke()
    })

    // head: slightly bigger, with eyes looking ahead
    const head = pts[0]
    const { x: dx, y: dy } = st.dir
    ctx.fillStyle = SNAKE_BLUE
    ctx.beginPath()
    ctx.arc(head.x, head.y, CELL * 0.46, 0, Math.PI * 2)
    ctx.fill()
    const ex = dy !== 0 ? 5.5 : 0
    const ey = dx !== 0 ? 5.5 : 0
    ;[1, -1].forEach((side) => {
      const px = head.x + dx * 5 + ex * side
      const py = head.y + dy * 5 + ey * side
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(px, py, 4.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#222c4e'
      ctx.beginPath()
      ctx.arc(px + dx * 1.8, py + dy * 1.8, 2.1, 0, Math.PI * 2)
      ctx.fill()
    })
  }, [])

  const startGame = useCallback(() => {
    const snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }]
    stateRef.current = {
      snake,
      prev: snake.map((p) => ({ ...p })),
      dir: { x: 1, y: 0 },
      queue: [],
      food: newFood(snake),
      speed: 180,
      lastTick: 0,
    }
    setScore(0)
    setNewBest(false)
    setCount(3)
    setPhase('countdown')
  }, [])

  const steer = useCallback((d) => {
    const st = stateRef.current
    if (!st) return
    if (st.queue.length < 3) st.queue.push(d)
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      const p = phaseRef.current
      const d = DIRS[e.key.length === 1 ? e.key.toLowerCase() : e.key]
      if (d && (p === 'playing' || p === 'countdown' || p === 'paused')) {
        e.preventDefault()
        steer(d)
        return
      }
      if (e.key === ' ') {
        e.preventDefault()
        if (p === 'playing') setPhase('paused')
        else if (p === 'paused') setPhase('playing')
        else if (p === 'idle' || p === 'over') startGame()
      }
      if (e.key === 'Enter' && (p === 'idle' || p === 'over')) startGame()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [steer, startGame])

  // countdown: 3… 2… 1… go
  useEffect(() => {
    if (phase !== 'countdown') return
    draw(1)
    const id = setInterval(() => {
      setCount((c) => {
        if (c <= 1) {
          clearInterval(id)
          setPhase('playing')
          return 0
        }
        return c - 1
      })
    }, 650)
    return () => clearInterval(id)
  }, [phase, draw])

  // game loop: fixed-step logic, 60fps interpolated rendering
  useEffect(() => {
    if (phase !== 'playing') return
    const st = stateRef.current
    let raf

    const doTick = () => {
      // take the next queued turn that isn't a reversal
      while (st.queue.length) {
        const cand = st.queue.shift()
        if (cand.x !== -st.dir.x || cand.y !== -st.dir.y) {
          st.dir = cand
          break
        }
      }
      const head = {
        x: (st.snake[0].x + st.dir.x + GRID) % GRID, // walls wrap around
        y: (st.snake[0].y + st.dir.y + GRID) % GRID,
      }
      const willEat = head.x === st.food.x && head.y === st.food.y
      // forgiving self-check: the tail cell is moving away unless we grow
      const body = willEat ? st.snake : st.snake.slice(0, -1)
      if (body.some((s) => s.x === head.x && s.y === head.y)) {
        setPhase('over')
        setScore((s) => {
          if (s > high) {
            setHigh(s)
            setNewBest(true)
          }
          return s
        })
        return false
      }
      st.prev = st.snake.map((p) => ({ ...p }))
      st.snake = [head, ...st.snake]
      if (willEat) {
        setScore((s) => s + 1)
        st.food = newFood(st.snake)
        st.speed = Math.max(110, st.speed - 3)
        eatPop()
      } else {
        st.snake.pop()
      }
      return true
    }

    st.lastTick = performance.now()
    const loop = (now) => {
      if (now - st.lastTick >= st.speed) {
        if (!doTick()) return
        st.lastTick = now
      }
      draw(Math.min(1, (now - st.lastTick) / st.speed))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const overlay = (children) => (
    <div style={{
      position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 12,
      background: 'rgba(36,48,18,0.55)', borderRadius: 6, color: '#fff',
      backdropFilter: 'blur(2px)',
    }}>
      {children}
    </div>
  )

  return (
    <div className="card game-card">
      <h2 className="section-title">Snake</h2>
      <div className="game-sub">Arrows / WASD or the pad · walls wrap around · Space pauses</div>
      <div style={{ position: 'relative', width: SIZE + 12, margin: '0 auto', maxWidth: '100%' }}>
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          style={{ display: 'block', border: `6px solid ${FRAME}`, borderRadius: 12, background: BOARD_A, maxWidth: '100%' }}
        />

        {phase === 'idle' && overlay(
          <>
            <div style={{ fontSize: 40 }}>🐍</div>
            <button className="btn accent" onClick={startGame}>Start game</button>
            <div style={{ fontSize: 12, opacity: 0.8 }}>or press Space</div>
          </>
        )}
        {phase === 'countdown' && overlay(
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 72, fontStyle: 'italic' }} key={count}>{count}</div>
        )}
        {phase === 'paused' && overlay(
          <>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontStyle: 'italic' }}>Paused</div>
            <button className="btn accent" onClick={() => setPhase('playing')}>Resume</button>
          </>
        )}
        {phase === 'over' && overlay(
          <>
            <div style={{ fontSize: 34 }}>{newBest ? '🏆' : '🍎'}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontStyle: 'italic' }}>
              {newBest ? `New best — ${score}!` : `${score} apple${score === 1 ? '' : 's'} eaten`}
            </div>
            <button className="btn accent" onClick={startGame}>Play again</button>
          </>
        )}
      </div>

      <div className="game-meta">
        <span>🍎 <strong>{score}</strong></span>
        <span>🏆 Best <strong>{high}</strong></span>
        {phase === 'playing' && <button className="btn ghost small" onClick={() => setPhase('paused')}>Pause</button>}
      </div>

      <div className="dpad">
        <span />
        <button onClick={() => steer({ x: 0, y: -1 })} aria-label="Up">▲</button>
        <span />
        <button onClick={() => steer({ x: -1, y: 0 })} aria-label="Left">◀</button>
        <button onClick={() => steer({ x: 0, y: 1 })} aria-label="Down">▼</button>
        <button onClick={() => steer({ x: 1, y: 0 })} aria-label="Right">▶</button>
      </div>
    </div>
  )
}

/* ———— Wordle ———— */

const KB_ROWS = ['qwertyuiop', 'asdfghjkl', '⏎zxcvbnm⌫']

function evaluate(guess, answer) {
  const res = Array(5).fill('miss')
  const pool = answer.split('')
  guess.split('').forEach((ch, i) => {
    if (ch === answer[i]) {
      res[i] = 'hit'
      pool[pool.indexOf(ch)] = null
    }
  })
  guess.split('').forEach((ch, i) => {
    if (res[i] === 'miss' && pool.includes(ch)) {
      res[i] = 'near'
      pool[pool.indexOf(ch)] = null
    }
  })
  return res
}

const WIN_MSGS = ['Unbelievable!! 🤯', 'Genius! 🧠', 'Brilliant! ✨', 'Splendid! 🌟', 'Nice one! 👏', 'Phew — close call! 😅']
const CONFETTI_COLORS = ['#e7471d', '#ffb02e', '#ffe14d', '#4caf50', '#5dc8ff', '#d98cff']

function pickWord(exclude) {
  const cat = WORD_CATEGORIES[Math.floor(Math.random() * WORD_CATEGORIES.length)]
  let word
  do {
    word = cat.words[Math.floor(Math.random() * cat.words.length)]
  } while (word === exclude && cat.words.length > 1)
  return { word, cat }
}

function WordleGame() {
  const [round, setRound] = useState(() => pickWord())
  const [guesses, setGuesses] = useState([])
  const [current, setCurrent] = useState('')
  const [status, setStatus] = useState('playing') // playing | win | lose
  const [shake, setShake] = useState(false)
  const [hint, setHint] = useState(null) // { pos, letter }
  const [stats, setStats] = useStored('wordleStats', { played: 0, wins: 0, streak: 0, best: 0 })
  const answer = round.word

  const submit = useCallback(() => {
    if (current.length !== 5) {
      setShake(true)
      setTimeout(() => setShake(false), 400)
      return
    }
    const next = [...guesses, current]
    setGuesses(next)
    setCurrent('')
    if (current === answer) {
      setStatus('win')
      setTimeout(playChime, 1400) // after the tiles flip
      setStats((s) => {
        const streak = s.streak + 1
        return { played: s.played + 1, wins: s.wins + 1, streak, best: Math.max(s.best, streak) }
      })
    } else if (next.length >= 6) {
      setStatus('lose')
      setStats((s) => ({ ...s, played: s.played + 1, streak: 0 }))
    }
  }, [current, guesses, answer, setStats])

  const useHint = () => {
    if (hint || status !== 'playing') return
    const open = []
    for (let i = 0; i < 5; i++) {
      if (!guesses.some((g) => g[i] === answer[i])) open.push(i)
    }
    const pos = open[Math.floor(Math.random() * open.length)]
    setHint({ pos, letter: answer[pos] })
  }

  const type = useCallback(
    (ch) => {
      if (status !== 'playing') return
      if (ch === '⏎') submit()
      else if (ch === '⌫') setCurrent((c) => c.slice(0, -1))
      else if (current.length < 5) setCurrent((c) => c + ch)
    },
    [status, submit, current.length]
  )

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey) return
      if (e.key === 'Enter') type('⏎')
      else if (e.key === 'Backspace') type('⌫')
      else if (/^[a-z]$/i.test(e.key)) type(e.key.toLowerCase())
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [type])

  const keyState = {}
  guesses.forEach((g) => {
    const res = evaluate(g, answer)
    g.split('').forEach((ch, i) => {
      const rank = { hit: 3, near: 2, miss: 1 }
      if ((rank[res[i]] || 0) > (rank[keyState[ch]] || 0)) keyState[ch] = res[i]
    })
  })

  const restart = () => {
    setRound(pickWord(answer))
    setGuesses([])
    setCurrent('')
    setStatus('playing')
    setHint(null)
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const confetti = useMemo(() => {
    if (status !== 'win') return null
    return Array.from({ length: 48 }, (_, i) => ({
      left: Math.random() * 100,
      delay: 1.3 + Math.random() * 0.7,
      dur: 1.8 + Math.random() * 1.4,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    }))
  }, [status])

  const winRow = guesses.length - 1

  return (
    <div className="card game-card">
      {confetti && (
        <div className="confetti">
          {confetti.map((p, i) => (
            <i key={i} style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }} />
          ))}
        </div>
      )}

      <h2 className="section-title">Word Safari</h2>
      <div className="game-sub">Guess the 5-letter word in 6 tries — the category is your clue.</div>

      <div className="word-top">
        <span className="word-cat">{round.cat.emoji} {round.cat.name}</span>
        {status === 'playing' && (
          hint ? (
            <span className="hint-chip">💡 Letter {hint.pos + 1} is “{hint.letter.toUpperCase()}”</span>
          ) : (
            <button className="btn ghost small" onClick={useHint} disabled={guesses.length === 0} title={guesses.length === 0 ? 'Make a guess first' : 'Reveal one letter'}>
              💡 Hint
            </button>
          )
        )}
      </div>

      <div className="wordle-grid" style={shake ? { animation: 'shakeX 0.4s' } : {}}>
        {Array.from({ length: 6 }, (_, r) => {
          const guess = guesses[r]
          const isCurrent = r === guesses.length && status === 'playing'
          const letters = guess || (isCurrent ? current.padEnd(5) : '     ')
          const res = guess ? evaluate(guess, answer) : null
          return (
            <div className="wordle-row" key={r}>
              {Array.from({ length: 5 }, (_, c) => {
                const ch = letters[c]?.trim()
                const cls = res
                  ? `wtile ${res[c]} reveal ${status === 'win' && r === winRow ? 'dance' : ''}`
                  : `wtile ${ch ? 'filled' : ''}`
                return (
                  <div key={c} className={cls} style={res ? { '--fd': `${c * 0.22}s`, '--dd': `${1.3 + c * 0.09}s` } : {}}>
                    {ch || ''}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>

      <div className={`game-msg ${status === 'win' ? 'win delay' : status === 'lose' ? 'lose' : ''}`}>
        {status === 'win' && WIN_MSGS[winRow]}
        {status === 'lose' && `It was “${answer.toUpperCase()}” — better luck next safari!`}
      </div>

      {status === 'playing' ? (
        <div className="kb">
          {KB_ROWS.map((row) => (
            <div className="kb-row" key={row}>
              {row.split('').map((ch) => (
                <button
                  key={ch}
                  className={`${keyState[ch] || ''} ${ch === '⏎' || ch === '⌫' ? 'wide' : ''}`}
                  onClick={() => type(ch)}
                >
                  {ch === '⏎' ? 'enter' : ch === '⌫' ? 'del' : ch}
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <button className="btn accent" onClick={restart}>New word</button>
      )}

      <div className="word-stats">
        <span>Played <strong>{stats.played}</strong></span>
        <span>Won <strong>{stats.played ? Math.round((stats.wins / stats.played) * 100) : 0}%</strong></span>
        <span>Streak <strong>🔥 {stats.streak}</strong></span>
        <span>Best <strong>{stats.best}</strong></span>
      </div>
    </div>
  )
}

export default function Games() {
  return (
    <>
      <div className="eyebrow">Recharge</div>
      <h1 className="page-title">Break games</h1>
      <p className="page-sub">Five minutes of play, then back to it.</p>
      <style>{`@keyframes shakeX { 0%,100%{transform:none} 25%{transform:translateX(-6px)} 75%{transform:translateX(6px)} }`}</style>
      <div className="games-grid">
        <SnakeGame />
        <WordleGame />
      </div>
    </>
  )
}
