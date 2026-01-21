# J.O.B.S. AI - Autonomous Career Agent Platform

Welcome to your new AI Command Center. This platform uses a fleet of AI agents (Scout, Analyst, Writer, Applier) to automate your job search.

## 🚀 Quick Start (Local Development)

### 1. Start the Backend
The backend handles all AI logic, database connections, and browser automation (Playwright).

```bash
cd backend
npm install
npm run build   # Installs Playwright browsers
npm run dev     # Starts server on http://localhost:5000
```

**Environment Variables (.env)** in `backend/`:
- `MONGO_URI`: Your MongoDB connection string.
- `API_KEY`: Google Gemini API Key.
- `FRONTEND_URL`: `http://localhost:3000` (for CORS).

### 2. Start the Frontend
The frontend is a React/Vite dashboard.

```bash
cd frontend
npm install
npm run dev     # Starts dashboard on http://localhost:3000
```

### 3. Open Dashboard
Go to `http://localhost:3000` and register an account.

---

## 🌍 Production Deployment

### Backend (Render/Railway)
1. Push code to GitHub.
2. Create Web Service.
3. Root Directory: `backend`.
4. Build Command: `npm install && npm run build`.
5. Start Command: `npm start`.
6. Add ENV Variables from your `.env` file.

### Frontend (Vercel)
1. Push code to GitHub.
2. Import project in Vercel.
3. Root Directory: `frontend` (Edit the settings to point here!).
4. Build Command: `vite build`.
5. **Crucial**: Add Environment Variable `VITE_API_URL` = `https://your-backend-url.onrender.com/api`.

## 🤖 Agents Overview

- **Scout**: Browses web for jobs matching your profile.
- **Analyst**: Uses Gemini to score jobs based on your skills.
- **Writer**: Rewrites your CV markdown and generates Cover Letters.
- **Apply**: Uses Playwright to fill forms and upload PDFs.
- **Monitor**: Checks Gmail for interview invites.

Happy Hunting! 🎯
