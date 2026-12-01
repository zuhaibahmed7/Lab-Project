# AlumniConnect

An institutional Alumni Management System and real-time community workspace built for the **Sukkur IBA University Alumni Network** using Node.js, Express, EJS, WebSockets (`ws`), and MySQL (with an automatic pre-seeded in-memory fallback).

---

## Key Features

- **Instant Demo Access (No Login Required):** Visitors land directly in the workspace authenticated as a default demo alumnus (`Ayesha Siddiqui`) and can explore all seeded alumni, channels, messages, profiles, and inquiries immediately. An inline **Demo Account Switcher** in the sidebar allows switching between all 10 pre-seeded demo profiles on any page.
- **Dashboard Overview (`/`):** Displays total alumni, department count, city coverage, recent 7-day registrations, a latest-alumni table, a department distribution breakdown, and quick links to community channels.
- **Alumni Directory (`/alumni`):** Search by name, company, role, city, or student ID; filter by department and graduation batch; and switch between **Table** and **Cards** views.
- **Real-Time Chat Workspace (`/chat`):** Powered by `ws` WebSockets (`/ws`) with REST history/fallback endpoints (`/api/chat/messages`, `/api/presence`). Includes:
  - Public community channels (`General Lounge`, `Careers & Referrals`, `Engineering & Tech`, `City Chapters`) and 1-on-1 direct messages.
  - Real-time **Online / Offline** presence indicators and live peer counts.
  - Exact local date and time-to-the-second timestamps on every message.
  - Top-bar **Search** input to filter alumni by name in real time.
  - Typing indicators.
- **Profile Dossier (`/profile`, `/profile/:id`):** Full academic, career, and contact record for any alumnus, with inline editing for the currently active profile.
- **Contact Alumni Office (`/contact`):** Dedicated inquiry form persisted to `contact_inquiries` (with optional SMTP email notification via `nodemailer`), campus/chapter desk directory, and a **Recent Inquiries** log.
- **Authentication & Registration (`/login`, `/register`, `/logout`):** Password hashing with `bcryptjs`, session cookies via `express-session`, one-click demo sign-in cards, and optional welcome/admin emails on registration.

---

## Tech Stack

- **Runtime & Server:** Node.js, Express (`express`, `express-session`)
- **Templating & UI:** EJS (`ejs`), custom institutional stylesheet (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`)
- **Real-Time Messaging:** WebSockets (`ws`) attached to the HTTP server on `/ws`
- **Database:** MySQL (`mysql2/promise`) with automatic fallback to a pre-seeded in-memory store when MySQL is unavailable
- **Security & Email:** `bcryptjs`, `nodemailer`

---

## Project Structure

```text
.
├── database.sql            # MySQL schema (alumni, chat_messages, contact_inquiries)
├── db.js                   # MySQL pool, auto-seeding, and in-memory fallback store
├── server.js               # Express routes, session handling, WebSocket hub, SMTP mailer
├── package.json            # Dependencies and npm scripts
├── .env.example            # Environment variable template
├── public/
│   ├── css/style.css       # Workspace, navbar, directory, chat, profile, and form styles
│   ├── js/chat.js          # Client-side WebSocket chat, presence, search, and timestamps
│   ├── assets/             # Static visual assets
│   └── images/             # Campus imagery
└── views/
    ├── partials/
    │   ├── header.ejs      # Sidebar navigation, topbar, public navbar, and font imports
    │   └── footer.ejs      # Workspace wrapper closing and footer links
    ├── index.ejs           # Dashboard overview
    ├── alumni.ejs          # Directory (Table & Cards views)
    ├── chat.ejs            # Real-time WebSocket chat workspace
    ├── contact.ejs         # Contact Alumni Office & inquiry log
    ├── profile.ejs         # Alumnus dossier & inline profile editor
    ├── login.ejs           # Email/password login + one-click demo cards
    ├── register.ejs        # New alumnus registration form
    └── message.ejs         # Confirmation / error feedback view
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables (Optional)

Copy `.env.example` to `.env` and fill in any values you want to customize:

```bash
cp .env.example .env
```

| Variable | Description | Default / Behavior |
| :--- | :--- | :--- |
| `PORT` | HTTP & WebSocket server port | `3000` |
| `SESSION_SECRET` | Secret key for `express-session` | Dev fallback secret |
| `DB_HOST` | MySQL host | `localhost` |
| `DB_USER` | MySQL username | `root` |
| `DB_PASS` | MySQL password | `root` |
| `DB_NAME` | MySQL database name | `alumni_system` |
| `SMTP_HOST` | Outbound SMTP host (e.g., `smtp.gmail.com`) | Optional (email skipped if unset) |
| `SMTP_PORT` | Outbound SMTP port (`465` for SSL, `587` for TLS) | `587` |
| `MAIL_USER` | SMTP account email address | Optional |
| `MAIL_PASS` | SMTP password or app password | Optional |
| `ADMIN_EMAIL` | Recipient for admin registration & contact alerts | Falls back to `MAIL_USER` |

### 3. Database Setup (Optional)

If you have MySQL running locally, import `database.sql`:

```bash
mysql -u root -p < database.sql
```

When MySQL starts with an empty `alumni` table, `db.js` automatically seeds the 10 demo alumni accounts and sample channel/DM messages. If MySQL is not running or unreachable, the app seamlessly falls back to the pre-seeded in-memory store so every feature continues to work out of the box.

### 4. Run the Application

```bash
# Development / Preview
npm run dev

# Syntax check
npm run build

# Production start
npm start
```

Open `http://localhost:3000` in your browser.

---

## Demo Accounts

All 10 pre-seeded demo alumni use the password **`demo1234`** (for manual sign-in on `/login`) and can also be activated instantly via the sidebar switcher or `/login` demo cards:

| Name | Email | Department | Batch | City |
| :--- | :--- | :--- | :---: | :--- |
| Ayesha Siddiqui *(default)* | `ayesha.siddiqui@alumni.iba.edu.pk` | Computer Science | 2020 | Karachi |
| Bilal Memon | `bilal.memon@alumni.iba.edu.pk` | Business Administration | 2019 | Dubai |
| Sana Qureshi | `sana.qureshi@alumni.iba.edu.pk` | Computer Science | 2021 | Islamabad |
| Hamza Shaikh | `hamza.shaikh@alumni.iba.edu.pk` | Software Engineering | 2018 | Lahore |
| Zainab Bhutto | `zainab.bhutto@alumni.iba.edu.pk` | Electrical Engineering | 2022 | Sukkur |
| Usman Talpur | `usman.talpur@alumni.iba.edu.pk` | Information Technology | 2023 | Karachi |
| Fariha Laghari | `fariha.laghari@alumni.iba.edu.pk` | Software Engineering | 2020 | Karachi |
| Maham Soomro | `maham.soomro@alumni.iba.edu.pk` | Computer Science | 2024 | Lahore |
| Saad Mahar | `saad.mahar@alumni.iba.edu.pk` | Business Administration | 2021 | Karachi |
| Daniyal Khoso | `daniyal.khoso@alumni.iba.edu.pk` | Computer Science | 2025 | Dubai |

---

## Routes & Endpoints

- `GET /` — Dashboard overview & department analytics
- `GET /alumni` — Searchable & filterable alumni directory (`?q=`, `?department=`, `?year=`, `?view=table|cards`)
- `GET /chat` — Real-time WebSocket chat workspace (`?room=`, `?user=`)
- `GET /api/chat/messages` — Fetch room message history (`?room=`)
- `POST /api/chat/messages` — Send a message via HTTP API
- `GET /api/presence` — Retrieve currently online user IDs
- `WS /ws` — WebSocket endpoint for `room:join`, `message:send`, `typing`, and `presence:update`
- `GET /profile`, `GET /profile/:id`, `POST /profile` — View and update alumnus dossier
- `GET /contact`, `POST /contact` — Alumni office directory, inquiry form, and inquiry log
- `GET /login`, `POST /login`, `POST /login/demo`, `GET /logout` — Session authentication and demo switching
- `GET /register`, `POST /register` — Register a new alumnus account
