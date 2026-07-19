# ⚡ DayRace: Gamified Daily Productivity Planner

Welcome to **DayRace**, a full-stack gamified daily productivity web application built with React (Vite) + Tailwind CSS on the frontend and Node.js + Express + MongoDB on the backend. 

DayRace turns your daily task checklist into a competitive race course where you defend your streak, race against your friends (and simulated bot opponents), and track your focus sessions directly on your dashboard.

---

## 🚀 Key Functionality & Features Created

### 1. 🔑 Gamified Authentication & Session Sync
- **Secure Auth Flow**: Signup/Login system utilizing `bcryptjs` password hashing and secure JSON Web Tokens (JWT) for authentication.
- **Streak Tracker**: User profiles store and synchronize daily streaks. Streaks automatically increase when completing a perfect day (all tasks done) and reset to zero if any task is failed.

### 2. 🤖 Interactive SVG Mascot Companion ("Glow")
- **Custom SVG Animations**: Glow is a custom CSS-animated robot companion that changes moods based on your progress.
- **Emotional Expressiveness**: Glow supports 7 distinct states:
  - `idle`: Friendly blinking eyes and cute orange smile.
  - `sweating`: Nervous yellow face and sweat droplets if a task has strikes.
  - `celebrate`: Dancing purple-to-pink gradient, happy eyes and red cheeks when you complete a task.
  - `failed`: Downturned sad red face and crossed eyes if a task fails.
  - `eod_success`: Champion golden crown, big smiley face, and sparkling star eyes for a perfect day!
  - `eod_partial`: Shrugging slate face if the day was completed with some failures.

### 3. 🪄 AI Task Parser Wizard (Gemini AI Integration)
- **Natural Language Parsing**: Paste a raw, unstructured schedule (e.g. *"React setup at 11am for 30m, then design database at 1pm, gym at 5pm for 1h"*). The backend parses this text block using the Gemini API and constructs structured task objects.
- **Future Time Picker Constraints**: The scheduler forces all task start times to be in the local future (e.g. if it is currently 11:20 AM, the picker will only let you schedule tasks starting from 11:20 AM onwards).
- **Gemini Fallback Parser**: A local keywords parsing engine handles common keyword groupings (such as "vibecode", "antigravity", "auth") if the API is offline, creating structured, realistic default task checklists.

### 4. 🏎️ Connected Progress Race Track (Priority #1 Polish)
- **Visual Race Course**: Tasks are connected by progress nodes. As you complete tasks, a progress percentage connector line animates.
- **Sliding Racer Car**: A mini racing car emoji (`🏎️`) slides dynamically along the track from task to task, turning into a checkered finish flag (`🏁`) once the final node is reached.
- **Interactive Tooltips**: Hovering over nodes displays the task name, planned time, duration, and status.

### 5. ⏱️ Active Task Sidebar Focus Widget
- **Dashboard Sidebar Dock**: Active tasks run in a compact focus box in the sidebar, removing fullscreen page redirects so you can work distraction-free next to your schedule.
- **Pulsing Session Ring**: Highlights active tasks with warning indicators and pulsing notification nodes.
- **Cheat-proof Target Syncing**: Target timestamps are saved immediately in local storage. Refreshing the browser, closing tabs, or restarting the client will *not* cheat the timer; it resumes exactly at the elapsed duration.
- **Auto-Fail Policies**:
  - **5-Minute Start Delay**: You must click "Start Focus" on a pending task within 5 minutes of its scheduled start time, or it is automatically failed.
  - **20-Minute Buffer Time**: Once the primary countdown finishes, you have a 20-minute buffer window to click "Finish Task". If the buffer runs out, the task auto-fails in the database.
- **Task Extension Extenders**: Click "+5 Min" or "+10 Min" to dynamically extend the active task's duration in the database and advance the target timer instantly.

### 6. 👥 Social Friends Network & Leaderboard
- **Username Search Engine**: Query other registered users by username in a dedicated social network finder.
- **Bi-Directional Connections**: Add users to your friends list. Added friends show up on your social feed displaying their today progress lines and daily streaks.
- **Seeded Opponents**: If you haven't added friends yet, the dashboard leaderboard automatically seeds 3 mock competitors with simulated real-time progress:
  - `🏎️ RocketRacer` (Streak: 12, 3 tasks done)
  - `🛡️ FocusMaster` (Streak: 28, 2 tasks done)
  - `⚠️ DistractedDan` (Streak: 0, 1 task failed)
- **Descending Streak Ranking**: Leaderboards sort all racers in descending order of their streaks.

### 7. 📊 Profile Statistics & Analytical SVG Charts
- **Task Aggregation Cards**: Summary counters of total completed vs. failed tasks.
- **Weekly Bar Chart**: Custom responsive SVG rendering task completions (green bars) vs. failures (red bars) for each day of the current week. Includes hover-triggered tooltips.
- **Monthly Weekly Comparison Chart**: Custom SVG visualizer comparing completed/failed aggregates across the weeks of the current month.
- **Timeline Logs**: A scrollable list displaying the user's past day documents, status badges, task lists, and scores.

---

## 📂 Project Architecture

```
├── backend/
│   ├── middleware/
│   │   └── auth.js            # JWT Token validation middleware
│   ├── models/
│   │   ├── User.js            # User Schema (friends, streaks, passwordHash)
│   │   └── Day.js             # Day Schema (tasks list, dates, statuses)
│   ├── routes/
│   │   ├── auth.js            # Login & Signup routes
│   │   ├── day.js             # Task start, extend, complete, fail, and EOD routes
│   │   ├── ai.js              # Gemini text parsing and structuring fallbacks
│   │   └── user.js            # Stats compilation, friends management & history routes
│   └── server.js              # Express API Server bootstrap
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Dashboard.jsx  # Main user dashboard, active focus widget & leaderboard
    │   │   └── Mascot.jsx     # Glowing SVG companion Glow with 7 emotional expressions
    │   ├── views/
    │   │   ├── Friends.jsx    # Friend network manager & feeds
    │   │   └── Profile.jsx    # Analytics dashboard, SVG charts & history logs
    │   ├── App.jsx            # Layout navigation header, router and auth screen
    │   └── main.jsx           # React app mount
```