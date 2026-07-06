# START HERE — Aegis Medical Digital Twin

> **Beginner-friendly setup guide.** Pick your method and follow the steps.

---

## Prerequisites Check

Run these to verify your tools are installed:

```powershell
# Check Python version (need 3.11+)
python --version

# Check Node.js (need 20+)
node --version

# Check npm
npm --version

# Check Docker (optional but easiest)
docker --version
docker compose version
```

---

## METHOD 1 — Docker (Easiest, Recommended)

Docker automatically starts the database, cache, message broker, backend, and frontend in one command. **You do not need Python or Node.js installed separately.**

### Step 1 — Install Docker

Download and install **Docker Desktop**:
- Windows: https://www.docker.com/products/docker-desktop/
- After install, restart your computer.
- Verify: `docker --version`

### Step 2 — Set Up Environment

```powershell
# Navigate to project root
cd "E:\Coding\Kaggle X Google Agentic AI\Capstone Project"

# Copy environment file (the defaults work out of the box)
Copy-Item .env.example .env
```

### Step 3 — Build and Start Everything

```powershell
docker compose up --build
```

First build takes ~3–5 minutes (downloads images + installs packages).  
Subsequent starts are fast: `docker compose up`

### Step 4 — Open the App

| Service | URL |
|---|---|
| 🌐 Frontend dashboard | http://localhost:5173 |
| 📚 API docs (Swagger) | http://localhost:8000/docs |
| 🐰 RabbitMQ management | http://localhost:15672 |

### Step 5 — Log In

Use one of the pre-seeded demo accounts:

| Role | Username | Password |
|---|---|---|
| Patient | `patient1` | `patient123` |
| Doctor | `doctor` | `doctor123` |
| Admin | `admin` | `admin123` |

Or click the **Demo Login** buttons directly on the login screen.

### Stop Everything

```powershell
docker compose down

# To also delete all stored data (DB, cache):
docker compose down -v
```

---

## METHOD 2 — Local Development (No Docker)

Use this method if Docker is not available.

### Step 1 — Backend Setup

```powershell
# Navigate to project root
cd "E:\Coding\Kaggle X Google Agentic AI\Capstone Project"

# Create virtual environment (if not already created)
python -m venv .venv

# Activate virtual environment (Windows)
.venv\Scripts\Activate.ps1

# Install Python dependencies
pip install -r backend\requirements.txt
```

> If you see an error about `psycopg`, it is safe to ignore — the backend auto-falls back to SQLite without PostgreSQL.

### Step 2 — Start Backend

```powershell
# From project root (with .venv active)
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Expected output:
```
Database connection failed — falling back to SQLite: sqlite:///medical_digital_twin.db
✅ Database initialized and seeded
INFO: Uvicorn running on http://127.0.0.1:8000
```

### Step 3 — Frontend Setup

Open a **second** PowerShell window:

```powershell
# Navigate to frontend
cd "E:\Coding\Kaggle X Google Agentic AI\Capstone Project\frontend"

# Install Node.js packages (first time only)
npm install

# Start development server
npm run dev
```

Expected output:
```
  VITE v5.x.x  ready in 500ms

  ➜  Local:   http://localhost:5173/
```

### Step 4 — Open the App

- **App:** http://localhost:5173
- **API docs:** http://localhost:8000/docs

---

## Environment Setup (Optional)

To configure environment variables for local dev:

```powershell
# Copy the example file
Copy-Item .env.example .env

# Edit with notepad (or your editor)
notepad .env
```

Key variables to know:

```env
# Use PostgreSQL instead of SQLite (if you have Postgres installed)
DATABASE_URL=postgresql+psycopg://postgres:yourpassword@localhost:5432/medical_twin

# Use your own JWT secret
JWT_SECRET=your-long-random-secret-here
```

---

## Database Setup (PostgreSQL, optional)

The backend auto-creates all tables on startup.  
If you want to use PostgreSQL instead of the SQLite fallback:

```powershell
# 1. Install PostgreSQL 16 from https://www.postgresql.org/download/
# 2. Create database
psql -U postgres -c "CREATE DATABASE medical_digital_twin;"

# 3. Set DATABASE_URL in .env
# DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/medical_digital_twin

# 4. Restart the backend — it will use PostgreSQL and seed demo data
```

---

## Troubleshooting

### "Port already in use"
```powershell
# Find what is using port 8000
netstat -ano | findstr :8000

# Kill that process (replace PID with actual number)
taskkill /PID <PID> /F
```

### "npm install fails"
```powershell
# Clear npm cache and retry
npm cache clean --force
npm install
```

### "Execution policy error" (Windows)
```powershell
# Allow script execution for current session
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### "Backend shows CORS error in browser"
- Make sure the backend is running (port 8000)
- Make sure you are accessing the frontend via `http://localhost:5173` (not a different URL)

### "docker compose command not found"
- Make sure Docker Desktop is installed and running
- Try `docker-compose` (with a hyphen) for older versions

### "Login fails / no demo accounts"
- Check the backend terminal for seed errors
- Try `GET http://localhost:8000/health` — should return `{"status": "healthy"}`
- The backend seeds on startup; if it crashed, restart it

---

## What Each Service Does

| Service | Purpose | Port |
|---|---|---|
| **frontend** | React dashboard UI for patients, doctors, admin | 5173 |
| **backend** | FastAPI multi-agent REST API | 8000 |
| **db** | PostgreSQL — persists all patient/event/simulation data | 5432 |
| **redis** | Redis — caches twin state + recent events for speed | 6379 |
| **rabbitmq** | RabbitMQ — message broker for future A2A agent comms | 5672 / 15672 |

---

## Next Steps

Once the app is running:

1. Log in as **Patient 1** → submit a glucose event → run a simulation
2. Log in as **Doctor** → view both assigned patients
3. Log in as **Admin** → inspect system health
4. Read [ARCHITECTURE.md](./ARCHITECTURE.md) to understand the agent pipeline
5. Read [IMPLEMENTATION_CONTEXT.md](./IMPLEMENTATION_CONTEXT.md) for full technical reference
