# 🏋️‍♂️ TrainProject (TrainWithMe)

> **A 3D-Gamified, AI-Powered, Social Fitness & Coaching Ecosystem.**

Welcome to **TrainProject** (also known as *TrainWithMe*), a next-generation social fitness platform that combines cutting-edge Artificial Intelligence, interactive 3D elements, real-time computer vision pose estimation, geolocation tracking, and a comprehensive peer-to-peer coaching environment to revolutionize how athletes train, stay motivated, and interact with professional coaches.

---

## 🌟 Key Features

### 🤖 1. AI Coaching & Video Pose Analysis
* **Computer Vision Pose Detection:** Upload or record training videos to analyze body form, technique, and range of motion utilizing **MediaPipe Pose** and **TensorFlow.js** (supporting WebGPU hardware acceleration).
* **Detailed Form Diagnostics:** Receives precise score breakdowns (overall, technique, form) along with key structural recommendations, identifying specific improvement points.
* **Personalized AI Coach:** Interact directly with a private AI Fitness Coach powered by **Google Gemini** or **Groq SDK** to receive workout motivation, custom tips, and dynamic daily support.

### 🎮 2. 3D Avatar & Gamified Progression
* **Customizable 3D Avatars:** Unlock and equip modern 3D avatar gear (categorized into HAIR, SHIRT, PANTS, SHOES, and ACCESSORIES) with visual rarities ranging from `COMMON` to `LEGENDARY`.
* **Competitive Ranks:** Ascend through multiple competitive tiers (Bronze, Silver, Gold, Platinum, Diamond) with gorgeous, interactively viewable **3D Rank Badges** powered by Three.js / React Three Fiber.
* **XP & Streak Mechanics:** Earn XP for workouts, maintain streaks with point multipliers, and unlock specific milestone badges and achievements complete with multi-language descriptions.

### 🗺️ 3. Interactive Sport Zones & Maps
* **Leaflet Geolocation Mapping:** Use an interactive map powered by **React Leaflet** to discover nearby public **Sport Zones** (Gyms, Parks, Courts, Outdoor Tracks).
* **Training Partners:** Meet, message, and form training partnerships with other local athletes in your immediate vicinity.

### 👥 4. Guilds & Social Community
* **Community Social Feed:** Share media-rich posts, like, comment, and celebrate workout achievements, streaks, and milestones with friends.
* **Team Guilds:** Create or join active Guilds, collaborate on **Weekly Challenges** (XP Races, Workout Counts), and track your guild's rank on global leaderboards.
* **Guild Events & Guides:** Organize physical meetups with mapped coordinates or share training strategies in markdown guides with localized comments.

### 💼 5. Professional Coaching & Direct Mappings
* **Coach Mappings:** Connect directly with certified physical coaches.
* **Nutrition & Workout Planners:** Coaches can design full, day-by-day workout matrices (with sets, reps, focus, and rest times) and meal plans (complete with target calories, proteins, carbs, and fats).
* **Bookings & Messaging:** Schedule personal coaching sessions, track reservation statuses (Pending, Confirmed, Cancelled), and chat via integrated real-time direct messaging.

### 🌐 6. Native Multilingual Support
* Fully localized in **English (en)**, **French (fr)**, and **Arabic (ar)** (including Right-to-Left (RTL) layout support).
* Automated custom translation sync systems allowing translations to be updated or fetched dynamically.

---

## 🛠️ Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend Framework** | [Next.js 16 (App Router)](https://nextjs.org/) & [React 19](https://react.dev/) |
| **Styling & Animation** | [Tailwind CSS v4](https://tailwindcss.com/), [Framer Motion](https://www.framer.com/motion/) |
| **3D & Visuals** | [Three.js](https://threejs.org/), [@react-three/fiber](https://r3f.docs.pmnd.rs/), [@react-three/drei](https://github.com/pmndrs/drei) |
| **Database & ORM** | [Prisma ORM](https://www.prisma.io/) with **MySQL / MariaDB** |
| **Authentication** | [NextAuth.js v5 (Beta)](https://next-auth.js.org/) (OAuth & Credentials) |
| **State & Fetching** | [TanStack React Query v5](https://tanstack.com/query/latest) |
| **AI & Computer Vision** | [MediaPipe Pose](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker), [TensorFlow.js](https://www.tensorflow.org/js), [Groq SDK](https://groq.com/), [Google Generative AI](https://ai.google.dev/) |
| **Payments** | [Stripe SDK](https://stripe.com/) |
| **Communications** | [Twilio SDK](https://www.twilio.com/) (SMS OTP), [Nodemailer](https://nodemailer.com/) (SMTP) |
| **Localization** | [i18next](https://www.i18next.com/), [react-i18next](https://react.i18next.com/) |

---

## 📂 Project Structure

```bash
TrainProject/
├── prisma/                  # Database schema, migrations, and seeding scripts
│   ├── schema.prisma        # 900+ lines of robust database relational schema
│   ├── seed.ts              # Core db seeding (ranks, avatar items, zones, etc.)
│   └── seedPrompts.ts       # Seeds pre-defined system prompts for AI tools
├── public/                  # 3D assets, fonts, icons, and static content
├── src/
│   ├── actions/             # Server Actions for auth, profiles, plans, etc.
│   ├── app/                 # Next.js App Router folders
│   │   ├── (admin)/         # Secured admin panel
│   │   ├── (protected)/     # Protected user layout (dashboard, ai-coach, map, etc.)
│   │   ├── (public)/        # Landing page, authentication forms, and onboarding
│   │   └── api/             # API routes (stripe webhooks, video processors, etc.)
│   ├── components/          # Reusable UI parts, map wrappers, and 3D scenes
│   ├── constants/           # Translation dictionary keys, enums, UI constants
│   ├── contexts/            # Global contexts (Auth, React Query, Sidebar, etc.)
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # Shared utilities, Prisma client, and API wrappers
│   ├── middleware.ts        # Auth & route-protection middleware
│   └── routes.ts            # Route configuration setup
├── package.json             # Build config, scripts, and dependencies
└── tsconfig.json            # TypeScript settings
```

---

## 🚀 Getting Started

Follow these steps to run a copy of TrainProject locally on your machine.

### 📋 Prerequisites
* **Node.js** (v18 or higher recommended)
* A running **MySQL** or **MariaDB** database server
* A free [Gemini API Key](https://aistudio.google.com/apikey) or [Groq API Key](https://console.groq.com)
* (Optional) **Stripe** & **Twilio** developer credentials

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-username/TrainProject.git
cd TrainProject
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill out your local database connection and API credentials:
```bash
cp .env.example .env
```
Ensure `DATABASE_URL` is set to point to your active MySQL/MariaDB database instance.

### 3. Initialize & Seed Database
Initialize your tables, run migrations, and execute the pre-written Prisma seeds:
```bash
# Push schema changes to your database
npx prisma db push

# Run the core system seeds (Ranks, Achievements, Wearables, Zones)
npx prisma db seed

# Seed default AI motivation and system prompts
npm run seed:prompts
```

### 4. Run Development Server
Start the Next.js local development process:
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your web browser.

---

## 🧰 Translation & Maintenance Utilities

This repository contains robust helper scripts to manage structural translations (Arabic, French, English) inside the database.

* **Generate Missing Translations:** Translates any missing language strings using AI models.
  ```bash
  python generate_missing_translations.py
  ```
* **Inject Database Translations:**
  ```bash
  node insert_translations.cjs
  # Or target specific sections
  node insert_dashboard_translations.cjs
  node insert_map_translations.cjs
  ```
* **Extract & Audit Keys:**
  ```bash
  node extract_translations2.cjs
  node find_missing_keys.cjs
  ```

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
