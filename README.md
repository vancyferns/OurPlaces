# Our Places 📸 

A private, beautifully designed "digital scrapbook" for friend groups. 
Built with a heavily customized **Directus CMS** backend, a **Next.js 16** frontend, and designed to run **100% for free without a credit card**.

![Memory Map Preview](/guide/preview-placeholder.png) *(Preview placeholder)*

## 🏗️ The Streamlined Architecture

```text
┌─────────────────────────────────────────────┐
│              FRONTEND (Next.js)              │
│     Artistic UI · Map · Audio · Animations   │
└──────────────────┬──────────────────────────┘
                   │ Directus JS SDK (REST + WebSocket)
┌──────────────────▼──────────────────────────┐
│               DIRECTUS CMS                   │
│   Collections · Flows · WebSockets · Auth    │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│            Neon DB (PostgreSQL)              │
│  Directus mirrors this schema natively       │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│          Backblaze B2 (S3 Storage)           │
│  Photos · Videos · Voice Notes · 10GB Free    │
└─────────────────────────────────────────────┘
```

---

## 📦 The 100% Free Tech Stack (No Credit Card Required)

### Frontend
| Technology | Purpose | Free Tier Details |
|---|---|---|
| **Next.js 16** | App framework | Hosted freely on Vercel |
| **Tailwind v4** | Styling | Open Source |
| **Framer Motion** | Artistic animations | Open Source |
| **MapLibre GL JS** | Memory Map | **100% Free (OpenFreeMap vector tiles)** |
| **@directus/sdk** | API & Realtime client | Open Source |
| **Howler.js** | Interactive sound design | Open Source |

### Backend / CMS
| Technology | Purpose | Free Tier Details |
|---|---|---|
| **Directus 11** | Headless CMS + API + Auth | Open Source (self-hosted) |
| **Neon DB** | PostgreSQL database | **0.5 GB storage, 100 compute hours/month** |
| **Backblaze B2** | Media storage (photos/video/audio) | **10 GB storage, always free** |
| **Render** | Host Directus | **Free Web Service** (512MB RAM) |

---

## ✨ Features

- **Live Memory Threads:** WebSocket-powered realtime updates. When a friend posts a photo, video, or leaves a voice note, it appears instantly without refreshing.
- **Global Memory Map:** A beautifully styled, vintage MapLibre GL JS map using OpenFreeMap vector tiles that natively queries PostGIS points via Directus geometry fields.
- **Time Capsules:** Seal collections of memories. Directus Flows unlock them automatically on the set date, revealing a `canvas-confetti` explosion.
- **Future Messages:** Leave letters or voice notes that display a wax-seal until a future date is reached.
- **Artistic Polish:** Custom polaroid tilt algorithms, Framer Motion page transitions, and tactile sound design (camera shutters, UI clicks, success pops) via `Howler.js`.

---

## 🚀 Getting Started (Absolute Beginners)

We have created an extensive set of step-by-step guides in the `/guide` folder to help you deploy this application perfectly for free. Start here:

1. [Setting up Neon DB (Postgres)](./guide/neon.md)
2. [Setting up Backblaze B2 (File Storage)](./guide/backblaze-b2.md)
3. [Setting up Render (Backend Hosting)](./guide/render.md)
4. [Setting up Vercel (Frontend Hosting)](./guide/vercel.md)

### Local Development

1. **Start the Frontend:**
   ```bash
   npm install
   npm run dev
   ```
2. **Start the Backend (Directus):**
   Copy `.env.example` to `.env` and fill in your Neon and Backblaze B2 credentials.
   ```bash
   docker-compose up -d
   ```

*Enjoy your private, digital scrapbook!*
