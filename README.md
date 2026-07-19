# 🏎️ DayRace: Gamified Daily Productivity Racing Board

**DayRace** is a full-stack gamified productivity application that transforms the traditional, boring daily checklist into a high-octane racing track. Defend your streak, race against friends, watch your mascot's reactions, and optimize your schedule using AI.

Built with a premium dark-themed cyberpunk aesthetic using **React (Vite) + Tailwind CSS** on the frontend, and **Node.js + Express + MongoDB** on the backend.

---

## 🎨 Design & Aesthetic Identity
- **Neon Dark Glassmorphism**: Tailored HSL brand palettes featuring deep purples, vivid oranges, and glowing green/red indicators.
- **Dynamic Glow Cards**: Interactive dashboard panels utilize soft brand-colored hover glows without disruptive slanting or structural rotations.
- **Outfit Typography**: Rendered in modern Google Fonts for a clean, premium developer-centric presentation.

---

## 🚀 Complete Feature Walkthrough

### 1. 🔑 Gamified Authentication & Session Sync
- **Secure Password Hashing**: Registration and sign-in layers secured using `bcryptjs` and JSON Web Token (JWT) stateless sessions.
- **Streak Accountability**: Daily streaks are stored in your profile. Streaks automatically increase when completing a perfect day (105% completion) and reset to zero if any task is failed.
- **Orbiting Robot Companion**: The login/signup cards feature Glow (the mascot) revolving around the screen in a smooth CSS-orbit container that dynamically adapts radius based on device resolutions.

### 2. 🤖 Interactive SVG Mascot Companion ("Glow")
- **Emotional Expressiveness**: A custom SVG-rendered floating robot face featuring 6 reactive mood states:
  - `idle`: Friendly blinking eyes, deep-purple glass casing, and a cute orange smile. Used as the main navbar logo.
  - `sweating`: Nervous yellow eyes and physical sweat drops when working on tasks with active strikes.
  - `celebrate`: A dancing pink-purple gradient with happy arched eyes when you successfully complete a node.
  - `failed`: Downturned sad red face and crossed eyes (`X X`) when a task fails.
  - `eod_success`: Champion golden crown, big happy smile, and sparkling star eyes for completing a perfect day.
  - `eod_partial`: Shrugging slate-gray face if you completed the day with failed nodes.

### 3. 🪄 AI Task Parser Wizard (Gemini AI Integration)
- **Natural Language Parsing**: Paste any raw schedule block (e.g. *"React coding at 11am for 45m, lunch at 12:30, gym at 5pm for 1h"*). The backend communicates with Google Gemini to return a structured JSON array of tasks.
- **Future-Time Picker Constraint**: Start times are automatically verified to prevent scheduling tasks in the past.
- **Local Fallback Engine**: If the Gemini API key is missing or offline, a local keyword-regex parser acts as a safety gate to parse common tasks (e.g. "gym", "writing", "coding") instantly.

### 4. 🏎️ Connected Progress Race Track
- **Visual Race Timeline**: Connects daily tasks sequentially into an interactive roadmap.
- **Node-Anchored Bouncy Racer**: Instead of a sliding bar, a bouncing racing car emoji (`🏎️`) sits directly underneath the active node circle (scaled relative to screen/sidebar sizes). It turns into a checkered finish flag (`🏁`) once you reach the End-of-Day (EOD) node.
- **Z-Index Safe Tooltips**: Hovering over race nodes displays detailed cards showing scheduled times, durations, and statuses, with active z-index layers to prevent rendering under surrounding cards.

### 5. ⏱️ Active Task Focus Widget
- **No Page Redirects**: Focus mode runs in a compact widget docked in the sidebar, allowing you to manage tasks while keeping your primary schedule visible.
- **Cheat-Proof Target Syncing**: Target timestamps are saved in browser local storage. Refreshing the tab, closing the browser, or losing power will *never* reset the timers—it resumes tracking immediately.
- **Automatic Failure Policies**:
  - **5-Minute Start Window**: You must start the task focus session within 5 minutes of its planned start time, or it is automatically failed.
  - **20-Minute Grace Buffer**: Once the focus timer runs out, you have 20 minutes to click "Complete Task" before it auto-fails.
- **Timer Extenders**: Click `+5 Min` or `+10 Min` during active sessions to extend the task length in the database.

### 6. 👥 Social Network & Leaderboard
- **Username Search Engine**: Find and query active racers on the database.
- **Bi-Directional Friends List**: Adding a friend displays their active streak, daily progress track, and today's completions on your dashboard.
- **Streak-Sorted Leaderboard**: Places you and your friends on a leaderboard ranked in descending order of streaks.
- **Simulated Competitor Bots**: If you have no friends added, the system seeds 3 simulated bots (`🏎️ RocketRacer`, `🛡️ FocusMaster`, `⚠️ DistractedDan`) that display automated completion updates.

### 7. 📊 Profile Statistics & Analytical SVG Charts
- **Completed vs. Failed Cards**: Lifetime task trackers.
- **Weekly Performance Bar Chart**: Custom responsive SVG showing completed (green) vs. failed (red) tasks day-by-day with hover labels.
- **12-Week Focus Heatmap**: A Github-style contribution grid displaying task completions over 84 days. Styled in a custom purple-to-orange brand palette, complete with hover tooltips and z-index elevation.
- **Scrollable Timeline Logs**: Historical day cards showing the date, final day status, and individual task checklists.

---

## 📁 Project Architecture

```
├── backend/
│   ├── middleware/
│   │   └── auth.js            # JWT stateless verification
│   ├── models/
│   │   ├── User.js            # User profile data, streak tallies, friends list
│   │   └── Day.js             # Days collection, chronological tasks, statuses
│   ├── routes/
│   │   ├── auth.js            # Login, registration, token verification
│   │   ├── day.js             # Task start, extend, complete, fail, and EOD endpoints
│   │   ├── ai.js              # Gemini API integrations and parser fallbacks
│   │   └── user.js            # Analytical charts queries, search, profile details
│   └── server.js              # Express API Server bootstrap
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Dashboard.jsx  # Main feed, focus widget, race track, and leaderboard
    │   │   └── Mascot.jsx     # Glowing SVG companion Glow with 6 emotional states
    │   ├── views/
    │   │   ├── Friends.jsx    # Username search engine & friends feeds
    │   │   └── Profile.jsx    # 12-week heatmap, weekly SVG charts, and history logs
    │   ├── App.jsx            # Orbiting mascot landing page, navbar, and core router
    │   └── main.jsx           # App mount bootstrap
```

---

## 🛠️ Technology Stack
- **Frontend**: React (Vite), Tailwind CSS, Axios, Lucide React (Icons).
- **Backend**: Node.js, Express, MongoDB Atlas (Mongoose ODM), JWT, BcryptJS.
- **AI Engine**: Google Gemini API via OpenAI-compatible endpoints.

---

## 🚀 Installation & Local Setup

### 1. Prerequisites
- Install [Node.js](https://nodejs.org/) (v16+ recommended).
- Set up a local MongoDB instance or a [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster.

### 2. Clone and Setup Environment Variables
Create a `.env` file inside the `backend/` directory:
```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_signing_key
GEMINI_API_KEY=your_google_ai_studio_api_key
```

### 3. Install Dependencies
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 4. Start the Application
```bash
# In the backend directory
npm run dev

# In the frontend directory
npm run dev
```
Open [http://localhost:5173/](http://localhost:5173/) in your browser to start racing!