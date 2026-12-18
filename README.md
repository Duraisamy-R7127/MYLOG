# MYLOG — Your Personal Productivity Hub

MyLog is a full-stack personal productivity and academic management web application designed for college students. Built with React, Vite, Tailwind CSS, Node.js, Express, and MongoDB.

## Features
- **Authentication & Security**: JWT authentication, bcrypt password hashing, protected private routes, and user-isolated data access.
- **Application PIN Lock**: Optional 4-digit or 6-digit PIN lock with bcrypt hashing, rate-limited verification, inactivity auto-lock, Lock Now, and password recovery.
- **Dashboard**: Real-time statistics from MongoDB, Today's Schedule, Upcoming Deadlines, Recent Activities, Weekly Activity Chart, and Quick Actions.
- **Today's Works (Tasks)**: Full CRUD, automatic overdue detection (based on deadline, never startTime alone), search, filter, sort, and custom reminders.
- **Calendar**: Interactive FullCalendar (Month / Week / Day) displaying tasks, reminders, hackathon deadlines/rounds, and project deadlines. Click any date to create a task.
- **Notifications & Reminders**: Scheduled backend `node-cron` reminders, in-app notification center with unread badge, browser notifications, and optional Web Push (VAPID) for closed-browser alerts.
- **Hackathons**: Multi-round management (unlimited dynamic rounds), deadlines, links, team details, and document uploads.
- **My Projects**: Customizable project levels (default 7 levels), reorder/rename/delete levels, level tasks, and automatic progress calculation.
- **My Ideas**: Idea capture, status tracking, favorites, tags, reference links, and project linking.
- **Storage Modules**:
  - **Important Files** (PDF, PPT, PPTX, DOC, DOCX, XLS, XLSX, JPG, PNG, ZIP) with upload progress, preview, and download.
  - **My Certificates** with PDF/image preview and credential links.
  - **My Resume** with multi-version management, primary resume selection, PDF preview, and portfolio links.
- **Profile & Settings**: Profile picture upload, Dark/Light theme toggle, notification preferences, JSON data export, and account deletion.

---

## Prerequisites
- **Node.js** (v18+ recommended; tested on v24)
- **MongoDB** (Local MongoDB Community Server or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

---

## Setup Instructions (Windows PowerShell)

### 1. Configure Backend Environment Variables
Navigate to `backend` and copy `.env.example` to `.env`:
```powershell
cd backend
Copy-Item .env.example .env
```

Open `backend\.env` and update:
- `MONGODB_URI`: Set to `mongodb://127.0.0.1:27017/mylog` for local MongoDB, or your MongoDB Atlas connection string.
- `JWT_SECRET`: Set a strong random secret string (32+ characters).
- *(Optional)* For closed-browser Web Push notifications, generate VAPID keys:
  ```powershell
  npx web-push generate-vapid-keys
  ```
  Paste `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` into `backend\.env`.

### 2. Install Dependencies
From the `backend` folder:
```powershell
npm install
```

From the `frontend` folder:
```powershell
cd ..\frontend
npm install
```

### 3. Run the Application
Open two PowerShell terminals in the `MyLog` root folder:

**Terminal 1 — Backend (`http://localhost:3500`):**
```powershell
cd backend
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`):**
```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser!

### 4. Run Backend Integration Tests
```powershell
cd backend
npm test
```
