import { useState, useEffect, useRef, useCallback } from 'react'

const PREFIX = 'lifesync.'

// one-time migration: carry data over from the app's old name (Tempo)
try {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i)
    if (k && k.startsWith('tempo.')) {
      const nk = PREFIX + k.slice('tempo.'.length)
      if (localStorage.getItem(nk) == null) localStorage.setItem(nk, localStorage.getItem(k))
    }
  }
} catch { /* storage unavailable */ }

export function loadKey(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function saveKey(key, value) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value))
}

export function useStored(key, fallback) {
  const [value, setValue] = useState(() => loadKey(key, fallback))
  useEffect(() => {
    saveKey(key, value)
  }, [key, value])
  return [value, setValue]
}

export function todayKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

/* ---- audio: chime + ambient noise, all synthesized (no files) ---- */

let audioCtx = null
function ctx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)()
  if (audioCtx.state === 'suspended') audioCtx.resume()
  return audioCtx
}

export function playChime() {
  try {
    const ac = ctx()
    const notes = [523.25, 659.25, 783.99] // C5 E5 G5
    notes.forEach((freq, i) => {
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const t = ac.currentTime + i * 0.18
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(0.22, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.1)
      osc.connect(gain).connect(ac.destination)
      osc.start(t)
      osc.stop(t + 1.2)
    })
  } catch {
    /* audio unavailable */
  }
}

function makeNoiseBuffer(ac, brown) {
  const len = ac.sampleRate * 2
  const buffer = ac.createBuffer(1, len, ac.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    if (brown) {
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.5
    } else {
      data[i] = white
    }
  }
  return buffer
}

export class Ambient {
  constructor() {
    this.nodes = null
    this.kind = null
  }
  start(kind) {
    this.stop()
    const ac = ctx()
    const src = ac.createBufferSource()
    src.buffer = makeNoiseBuffer(ac, kind !== 'white')
    src.loop = true
    const filter = ac.createBiquadFilter()
    const gain = ac.createGain()
    if (kind === 'rain') {
      filter.type = 'bandpass'
      filter.frequency.value = 1400
      filter.Q.value = 0.4
      gain.gain.value = 0.16
    } else if (kind === 'brown') {
      filter.type = 'lowpass'
      filter.frequency.value = 500
      gain.gain.value = 0.25
    } else {
      filter.type = 'lowpass'
      filter.frequency.value = 6000
      gain.gain.value = 0.06
    }
    src.connect(filter).connect(gain).connect(ac.destination)
    src.start()
    this.nodes = { src, filter, gain }
    this.kind = kind
  }
  stop() {
    if (this.nodes) {
      try {
        this.nodes.src.stop()
      } catch { /* already stopped */ }
      this.nodes = null
      this.kind = null
    }
  }
}

export function notify(title, body) {
  if (!('Notification' in window)) return
  if (Notification.permission === 'granted') {
    new Notification(title, { body, silent: true })
  }
}

export function requestNotifyPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission()
  }
}

/* ---- pomodoro engine, lives at App level so it survives view switches ---- */

const BREAK_NUDGES = [
  'Eye rest: look at something 20 feet away for 20 seconds (20-20-20 rule).',
  'Stand up and stretch — reach for the ceiling, then touch your toes.',
  'Drink a glass of water. Hydration keeps focus sharp.',
  'Roll your shoulders back 10 times and unclench your jaw.',
  'Take 5 deep belly breaths — in for 4 counts, out for 6.',
  'Walk around the room. Movement resets your attention.',
  'Stretch your wrists and fingers — your hands work hard.',
  'Fix your posture: ears over shoulders, shoulders over hips.',
]

export function usePomodoro() {
  const [settings, setSettings] = useStored('pomoSettings', {
    focus: 25,
    short: 5,
    long: 15,
    rounds: 4,
    sound: true,
    notifications: true,
  })
  const [sessions, setSessions] = useStored('sessions', [])
  const [mode, setMode] = useState('focus')
  const [secondsLeft, setSecondsLeft] = useState(settings.focus * 60)
  const [running, setRunning] = useState(false)
  const [roundsDone, setRoundsDone] = useState(0)
  const [nudge, setNudge] = useState(null)
  const endRef = useRef(null)

  const durationFor = useCallback(
    (m) => ({ focus: settings.focus, short: settings.short, long: settings.long }[m] * 60),
    [settings]
  )

  const switchMode = useCallback(
    (m) => {
      setMode(m)
      setRunning(false)
      setSecondsLeft(durationFor(m))
      setNudge(m !== 'focus' ? BREAK_NUDGES[Math.floor(Math.random() * BREAK_NUDGES.length)] : null)
    },
    [durationFor]
  )

  useEffect(() => {
    if (!running) return
    endRef.current = Date.now() + secondsLeft * 1000
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((endRef.current - Date.now()) / 1000))
      setSecondsLeft(left)
      if (left <= 0) {
        clearInterval(id)
        setRunning(false)
        if (settings.sound) playChime()
        if (mode === 'focus') {
          const next = (roundsDone + 1) % settings.rounds === 0 ? 'long' : 'short'
          setSessions((s) => [...s, { d: todayKey(), m: settings.focus, t: Date.now() }])
          setRoundsDone((r) => r + 1)
          if (settings.notifications) notify('Focus session complete', 'Time for a break — you earned it.')
          switchMode(next)
        } else {
          if (settings.notifications) notify('Break is over', 'Ready for the next focus session?')
          switchMode('focus')
        }
      }
    }, 250)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  useEffect(() => {
    if (!running) setSecondsLeft(durationFor(mode))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.focus, settings.short, settings.long])

  useEffect(() => {
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
    const ss = String(secondsLeft % 60).padStart(2, '0')
    document.title = running ? `${mm}:${ss} · ${mode === 'focus' ? 'Focus' : 'Break'} — LifeSync` : 'LifeSync'
  }, [secondsLeft, running, mode])

  const start = () => {
    if (settings.notifications) requestNotifyPermission()
    setRunning(true)
  }

  return {
    settings,
    setSettings,
    sessions,
    mode,
    secondsLeft,
    running,
    roundsDone,
    nudge,
    start,
    pause: () => setRunning(false),
    reset: () => switchMode(mode),
    switchMode,
  }
}
