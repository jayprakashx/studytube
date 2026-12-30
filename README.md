# studytube
A distraction-free educational video platform built with React, Node.js, Express, MySQL, and Prisma — featuring YouTube API caching, educational scoring, timestamped notes with Markdown export, and contextual doubts.
# StudyTube — Distraction-Free Educational Video Platform

A full-stack MERN + MySQL learning platform that filters YouTube down to high-signal educational content, removing Shorts and algorithmic distractions.

🔗 **Live Demo:** https://<your-vercel-url>.vercel.app
🧪 **Demo Account:** `demo@studytube.app` / `Demo@1234` *(optional — create one on the live site)*

## Screenshots
![StudyTube Dark Mode](./docs/home-dark.png)
![StudyTube Watch Page & Notes](./docs/watch-tools.png)

## Key Features
- **Educational Scoring Engine:** Filters and ranks YouTube videos using configurable `ALLOW`/`BLOCK` keywords, channel approval status, duration checks (filtering out `<60s` Shorts), and official YouTube educational categories.
- **24-Hour Cache-First Search:** Stores query results in MySQL (`search_cache`) to reduce repeat YouTube Data API quota usage.
- **Personalized Feed Ranking:** Combines educational score, watch history recency decay, bookmarks, playlists, and refresh shuffling.
- **Study-Focused Watch Page:** Focus Mode, timestamped lecture notes with **Markdown (`.md`) cheat sheet export**, and contextual timestamped doubts with `?start=` video seeking.
- **Auth & RBAC Admin Panel:** JWT authentication with bcrypt password hashing, plus an Admin dashboard to moderate videos, approve/reject channels, and manage filter keywords.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, Axios, Lucide Icons
- **Backend:** Node.js, Express, JWT, bcryptjs
- **Database:** MySQL (TiDB Cloud) with Prisma ORM (16 relational tables)
- **Deployment:** Vercel (Frontend), Render (Backend), TiDB Cloud (Database)

## Architecture
`React (Vercel)` → `Express REST API (Render)` → `Prisma ORM / MySQL (TiDB Cloud)` + `YouTube Data API v3`

## Local Setup
1. Clone the repo and install dependencies in both `server/` and `client/`:
   ```bash
   cd server && npm install
   cd ../client && npm install
