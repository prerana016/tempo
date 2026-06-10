# 🔄 LifeSync — your whole day, in sync

**Live demo → [prerana16.github.io/lifesync](https://prerana16.github.io/lifesync/)**

A local-first personal productivity hub that keeps every part of a focused day in one place: planning, deep work, healthy habits, and proper breaks. Built with React + Vite, zero backend — your data never leaves your browser.

## ✨ Features

| Area | What you get |
|---|---|
| **Today** | Daily dashboard — open todos, today's events & habits, daily quote, rotating health/workout/food tip, travel fact |
| **Todos** | Quick add, due dates with overdue flags, urgent/important markers, Eisenhower matrix view |
| **Kanban** | 4-column drag & drop board (Backlog → To Do → In Progress → Done) |
| **Calendar** | Month view, click any day to manage events |
| **Pomodoro** | Configurable focus/break cycles, progress ring, chime + browser notifications, synthesized ambient sounds (rain / deep hum / soft static), wellness nudges on breaks, sidebar mini-timer |
| **Habits** | 7-day grid with streak tracking 🔥 |
| **Notes** | Brain-dump scratchpad — promote any note to a todo |
| **Stats** | Pomodoros, focus hours, tasks completed, 7-day focus chart, habit completion rate |
| **Break games** | 🐍 Google-style Snake (smooth gliding, wrap-around walls) and 🦁 Word Safari (category-themed Wordle with hints, streaks & confetti) |
| **Wellness** | Browseable health, workout & food tips plus travel facts |

## 🛠 Tech

- **React 18 + Vite** — no router, no state library; views are plain components, state lives in hooks
- **localStorage persistence** — every list, board, habit and stat survives reloads with no server
- **Web Audio API** — pomodoro chime, ambient noise generators and game sounds are synthesized in code (zero audio files)
- **Canvas** — Snake renders at 60fps with interpolated grid movement
- Hand-rolled design system: Fraunces + Instrument Sans, warm paper palette, terracotta accent

## 🚀 Run locally

```bash
git clone https://github.com/prerana16/lifesync.git
cd lifesync
npm install
npm run dev      # → http://localhost:5173
```

## 💾 Your data

LifeSync is **local-first**: everything is stored in your browser's localStorage, so it works offline and nothing is sent anywhere. That also means data is **per browser, per device**. To move or back up your data, use the sidebar buttons:

- **↓ Export data** — downloads a JSON backup
- **↑ Import data** — restores a backup on any device

## 📦 Deploying

Pushes to `main` auto-deploy to GitHub Pages via the included [workflow](.github/workflows/deploy.yml). The build is fully static (`npm run build` → `dist/`), so it also drops straight onto Netlify, Vercel or Cloudflare Pages.

---

*Built with [Claude Code](https://claude.com/claude-code).*
