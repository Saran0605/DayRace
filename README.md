# 🏎️ DayRace: Gamified Daily Productivity Racing Board

> Turn your to-do list into a race. Beat your streak. Beat your friends. Beat distraction.

---

## 📉 The Problem

Productivity isn't dying because people are lazy — it's dying because of **fragmented attention and zero accountability**.

- The average knowledge worker is productive for less than **6 hours of an 8-hour day**, and **79% of workers get distracted within the first hour** of starting a task.
- Every single interruption costs an average of **23+ minutes** to fully regain deep focus — meaning a handful of pings can quietly erase an entire morning.
- Workplace distractions alone are estimated to cost the **US economy $650 billion a year** — not from lack of effort, but from lack of structure and follow-through.
- Most existing productivity apps are just glorified checklists. Checking a box doesn't create accountability — and there's no cost to failing silently, alone, with no one watching.

**The gap isn't tools. It's motivation and accountability.** People don't stick to plans because nothing is at stake and no one else can see whether they followed through.

## 💡 Our Solution: Make the Day a Race

DayRace turns your daily schedule into a **visual race track**. Every task is a checkpoint. Complete it on time, and your racer moves forward. Fail it, and everyone on your leaderboard can see it too.

By combining **AI-powered planning**, **real-time focus tracking**, and **social accountability**, DayRace makes productivity feel like a game you don't want to lose — instead of a checklist you quietly abandon.

---

## 🚀 Features

### 🔑 Gamified Authentication & Session Sync
- Secure registration and login with **bcryptjs** password hashing and **JWT** stateless sessions.
- Persistent daily **streaks** — a perfect day increases your streak, one failed task resets it to zero.
- Animated orbiting mascot companion on the login/signup screen.

### 🤖 Glow — Your Reactive Mascot Companion
A custom SVG-rendered robot face that reflects your performance in real time, with 6 distinct emotional states:
| State | Trigger |
|---|---|
| `idle` | Default, calm state |
| `sweating` | Active task running low on time |
| `celebrate` | Task completed successfully |
| `failed` | Task missed or failed |
| `eod_success` | Perfect day — all tasks completed |
| `eod_partial` | Day ended with some failures |

### 🪄 AI Task Parser (Google Gemini)
- Paste a raw, unstructured plan (*"React coding at 11am for 45m, lunch at 12:30, gym at 5pm for 1h"*) and Gemini converts it into structured, schedulable tasks.
- Enforces future-only start times so tasks can't be backdated.
- **Local fallback parser** kicks in automatically if the AI API is unavailable, so the app never breaks mid-demo.

### 🏎️ Connected Progress Race Track
- Tasks are laid out as sequential checkpoints on a race line.
- A bouncing racer emoji tracks the currently active task and becomes a checkered flag 🏁 at End-of-Day.
- Hoverable tooltips show task name, scheduled time, duration, and status at a glance.

### ⏱️ Active Task Focus Widget
- Runs as a docked sidebar widget — no jarring fullscreen takeover, so your schedule stays visible while you work.
- **Cheat-proof timer sync**: target timestamps persist in local storage, so refreshing or closing the tab never resets your progress.
- Automatic accountability rules:
  - Must start a task within **5 minutes** of its scheduled time, or it auto-fails.
  - **20-minute grace buffer** after the timer ends to mark a task complete before it auto-fails.
  - **+5 / +10 minute** extenders for tasks that need more time.

### 👥 Social Network & Leaderboard
- Search and add friends by username.
- Friends' live progress tracks and streaks appear directly on your dashboard.
- Leaderboard auto-sorts by streak length.
- If you haven't added friends yet, simulated competitor bots (🏎️ RocketRacer, 🛡️ FocusMaster, ⚠️ DistractedDan) keep the race alive.

### 📊 Profile Statistics & Analytics
- Lifetime completed vs. failed task counters.
- Custom SVG **weekly bar chart** (completed vs. failed, day-by-day).
- **12-week GitHub-style heatmap** of daily completions.
- Scrollable historical log of past days with full task breakdowns.

---

## 🛠️ Technology Stack

**Frontend:** React (Vite), Tailwind CSS, Axios, Lucide React
**Backend:** Node.js, Express, MongoDB Atlas (Mongoose), JWT, bcryptjs
**AI Engine:** Google Gemini API

---

## 📁 Project Structure

```
├── backend/
│   ├── middleware/
│   │   └── auth.js            # JWT verification
│   ├── models/
│   │   ├── User.js            # Profile, streaks, friends list
│   │   └── Day.js             # Daily task documents & statuses
│   ├── routes/
│   │   ├── auth.js            # Login / registration
│   │   ├── day.js             # Task start / extend / complete / fail / EOD
│   │   ├── ai.js              # Gemini parsing + fallback engine
│   │   └── user.js            # Search, friends, stats, history
│   └── server.js              # Express bootstrap
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Dashboard.jsx  # Race track, focus widget, leaderboard
    │   │   └── Mascot.jsx     # Glow — reactive SVG companion
    │   ├── views/
    │   │   ├── Friends.jsx    # Search & friend feeds
    │   │   └── Profile.jsx    # Charts, heatmap, history
    │   ├── App.jsx            # Router, navbar, landing page
    │   └── main.jsx           # App entry point
```

---

## ⚙️ Setup & Installation

**Prerequisites:** Node.js v16+, MongoDB Atlas cluster (or local MongoDB), Google Gemini API key.

**1. Clone the repo**
```bash
git clone https://github.com/Saran0605/DayRace.git
cd DayRace
```

**2. Configure environment variables**

Create a `.env` file inside `backend/`:
```
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_signing_key
GEMINI_API_KEY=your_google_ai_studio_api_key
```

**3. Install dependencies**
```bash
cd backend && npm install
cd ../frontend && npm install
```

**4. Run the app**
```bash
# Terminal 1 — backend
cd backend && npm run dev

# Terminal 2 — frontend
cd frontend && npm run dev
```

Open **http://localhost:5173** and start racing 🏁

---

## 🔗 Live Demo

**Deployed App:** [day-race.vercel.app](https://day-race.vercel.app/)
**GitHub Repo:** [github.com/Saran0605/DayRace](https://github.com/Saran0605/DayRace)
