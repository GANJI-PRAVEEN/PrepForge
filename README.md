# 📚 PrepForge

## AI Tutor

Sign in and open `/tutor`, or choose **Ask AI** on a sheet row. The tutor supports Java, C++ and Python. Use the hint button to progress through observation, strategy, algorithm and full solution. **Show Optimized Solution** explicitly requests code immediately. Reviews are static. Interviews run for three answers or until you select **Finish & summarize**.

### Setup and deployment

1. Use Node 22.12+ and run `npm ci` separately in `backend` and `frontend`. Keep the existing backend `GOOGLE_CLIENT_ID`, `GMAIL_USER` and `GMAIL_PASS` settings.
2. Create a key in [Groq Console](https://console.groq.com/keys) on the Free plan. Set `GROQ_API_KEY` in `backend/.env` and in the Render backend environment. Optionally set `GROQ_MODEL` to `openai/gpt-oss-120b` (default) or `openai/gpt-oss-20b`. These are Groq model identifiers. No OpenAI key is used. Keep the Groq organization on Free to avoid charges. Confirm [current limits](https://console.groq.com/docs/rate-limits) before rollout. Locally set `MONGO_URI`, `JWT_SECRET`, `PORT=8000` and `CORS_ORIGINS=http://localhost:5173`. Start with `npm start`.
3. In `frontend/.env.local` set `VITE_API_URL=http://localhost:8000` and retain `VITE_GOOGLE_CLIENT_ID`. Run `npm run dev`. Never put provider credentials in Vite variables.
4. On Render use the backend directory, `npm ci` and `npm start`. Set the backend variables in Render and use its assigned port. The existing Vercel origin is allowed. Add any extra origins via comma-separated `CORS_ORIGINS`. Deploy the backend first. On Vercel use the frontend directory, `VITE_API_URL=https://dsa-sheets-final.onrender.com`, the Google client ID, `npm run build` and output directory `dist`. Redeploy after changing Vite variables.
5. Run `node --test tutor.test.js` in backend for isolated HTTP checks with mocked persistence and model responses. Run `npm run build` in frontend. On staging verify a real model response, refresh and reopen the chat, advance a hint and delete the chat.

### Data and limits

Model input text is also bounded to 40,000 UTF-8 bytes, including instructions. Older pairs of turns drop out of model context first. The stored conversation remains intact.

- The JWT-protected `/api/dsa-sheets/ai` router supports GET history, POST turns, GET/PATCH/DELETE by conversation ID and GET `/practice`. MongoDB creates the conversations collection on use. Chat messages and pasted code remain in MongoDB until deleted. Relevant context and recent turns go to Groq. Avoid sensitive submissions. Older turn pairs are trimmed above 14,000 bytes, retaining the current message and problem record. All students share the provider quota. Requests stop at provider limits without switching to paid services.
- Add optional string fields `statement`, `inputFormat`, `outputFormat` and `constraints` to existing Problem documents from authorized content. Stored values override the four link-specific examples in `backend/src/ai/context.js`. Other records use available metadata. Links are never fetched.
- Recommendations rank topics by completion and pick easier unsolved problems first. Practice days count distinct UTC dates among currently solved records over seven days. Only new solves receive `solvedAt`. Removing a solve removes that record.
- Limits per user per server process are 60 requests and 10 generation requests per minute. Use a shared rate-limit store when scaling horizontally. Each chat supports 30 turns. Inputs allow 8,000 characters plus up to 24,000 recent history characters and 8,000 problem characters. Each request allows 3,000 output tokens and a 35-second provider timeout. When Groq cuts off a visible answer, **Continue answer** appends another response to the same turn using the shared quota. Continuations stop once the answer reaches 64,000 characters. Change providers in `backend/src/ai/provider.js`.

> **One platform. Multiple curated sheets. Your complete DSA journey.**

A full-stack web application that centralizes top curated DSA problem sheets — **Striver**, **Love Babbar**, and **ApnaCollege** — into a single searchable, topic-organized platform with progress tracking, bookmarking, and personalized study paths.

---

## 🌐 Live Demo

<!-- Add your deployed link here -->
[https://dsasheets2.vercel.app/](https://dsasheets2.vercel.app/)

---

## ✨ Features

| Feature | Description |
|---|---|
| 📋 **Sheet Aggregation** | Browse Striver, Love Babbar, and ApnaCollege sheets in one place |
| 🗂️ **Topic View** | Problems grouped by topic — Arrays, Graphs, DP, Trees, and more |
| 🔍 **Smart Search & Filter** | Filter by keyword, difficulty, company tag, or topic |
| 📄 **Problem Detail Page** | Full problem statement, tags, difficulty, example I/O, and references |
| ✅ **Solve Tracking** | Mark problems as Solved / Attempted / Skipped with persistent progress |
| 👤 **User Accounts** | Signup, login, secure password hashing, and user profiles |
| 📊 **Progress Analytics** | Track solved counts, topic completion %, streaks, and summary stats |
| 🔖 **Bookmarks & Notes** | Save problems and attach personal notes |
| 📦 **Import / Export** | JSON import/export of converted sheets for offline use |
| 📱 **Responsive UI** | Clean, animated UI that works on desktop and mobile |
| 🛠️ **Developer Tools** | Scripts for data conversion, password hashing, and API CRUD routes |

---


## 🚀 Tech Stack

**Frontend**
- HTML / CSS / JavaScript (Vite)
- Responsive, animated UI

**Backend**
- Node.js + Express
- REST API with full CRUD support

**Database**
- MongoDB (Users, Problems, Sheets, Progress models)

**Auth & Security**
- JWT-based authentication
- bcrypt password hashing

**Deployment**
- Vercel (frontend) + Backend hosting ready

---

## 🗂️ Project Structure

```
PrepForge/
├── frontend/
│   ├── src/
│   │   ├── pages/          # Home, Topics, Problem Detail, Progress
│   │   └── components/     # Reusable UI components
│   ├── convertedSheet/     # JSON conversion scripts for sheets
│   └── vite.config.js
│
├── backend/
│   ├── models/
│   │   ├── users.js
│   │   ├── problems.js
│   │   ├── sheets.js
│   │   └── progress.js
│   ├── routes/             # API endpoints
│   ├── scripts/
│   │   └── hashExistingPasswords.js
│   └── server.js
│
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)

### 1. Clone the Repository

```bash
git clone https://github.com/GANJI-PRAVEEN/DSA_Sheets.git PrepForge
cd PrepForge
```

### 2. Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Start the server:

```bash
npm run dev
```

### 3. Setup Frontend

```bash
cd frontend
npm install
npm run dev
```

The app will run at `http://localhost:5173`

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/signup` | Register a new user |
| `POST` | `/api/auth/login` | Login and get JWT |
| `GET` | `/api/problems` | Get all problems (with filters) |
| `GET` | `/api/problems/:id` | Get a single problem |
| `POST` | `/api/progress` | Update solve status |
| `GET` | `/api/progress/:userId` | Get user's progress |
| `GET` | `/api/sheets` | Get all available sheets |

---

## 👥 Who Is This For?

<details>
<summary><b>🎓 New Learner</b> — Start practicing systematically</summary>

Sign up → Open Topics View → Pick a foundational topic (Arrays, Strings, Two Pointers) → Mark 10 problems as attempted per week → Review mistakes with bookmarks.

</details>

<details>
<summary><b>💼 Interview Aspirant</b> — Focused interview readiness</summary>

Use company tags + difficulty filters → Follow a 6-week schedule → Simulate interviews with medium-hard problems → Track readiness via the Progress Dashboard.

</details>

<details>
<summary><b>⚡ Competitive Coder</b> — Maximum problem throughput</summary>

Leverage sheet aggregation + search filters → Timed problem sessions → Rotate across topics → Export/import sheets for offline practice.

</details>

<details>
<summary><b>📋 Instructor / Mentor</b> — Assign problems and monitor learners</summary>

Use topic groupings and difficulty tags → Generate weekly assignments → Export problem sets as JSON for class distribution.

</details>

<details>
<summary><b>🔬 Data-Driven Learner</b> — Improve using analytics</summary>

Identify weak areas via per-topic completion stats → Spend 2x time on topics with <40% completion → Track improvement over 4 weeks.

</details>

---

## 📈 Key Metrics (For PMs / Stakeholders)

- **DAU** — Daily active users
- **Weekly Solved Problems per User**
- **Topic Completion Rate**
- **Signup Conversion Rate**
- **Streak Retention**

> Models available: `users`, `progress`, `sheets`, `problems`

---

## 🤝 Contributing

Contributions are welcome! To add a new DSA sheet:

1. Add the raw JSON data to `frontend/convertedSheet/`
2. Run the conversion script to normalize format
3. Add entries to the `sheets` model in the backend
4. Update the relevant API routes
5. Test locally — verify problems appear in Topic View and Search
6. Submit a Pull Request 🎉

---

## 📝 License

This project is licensed under the [MIT License](LICENSE).

---

## 🙌 Acknowledgements

- [Striver's A2Z DSA Sheet](https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/)
- [Love Babbar's DSA Sheet](https://www.geeksforgeeks.org/dsa-sheet-by-love-babbar/)
- [ApnaCollege DSA Sheet](https://www.apnacollege.in/)

---

<p align="center">
  Built with ❤️ for DSA learners everywhere
</p>

