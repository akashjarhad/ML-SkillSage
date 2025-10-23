# SkillSage Project Startup Scripts

## Frontend (Main Application)
To start the frontend development server:
```powershell
npm run dev
```
The frontend will be available at: http://localhost:8080

## Backend (API Server)
To start the backend server:
```powershell
cd backend
npm run dev
```
Or use the PowerShell script:
```powershell
cd backend
.\start-server.ps1
```
The backend API will be available at: http://localhost:5000

## Environment Configuration
The project now uses the new Supabase database with the following configuration:

**Frontend Environment Variables** (`.env`):
- `VITE_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`

**Backend Environment Variables** (`backend/.env`):
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_KEY`

## Database Migration
The project is now configured to use the new Supabase instance:
- **New URL**: https://efcrvfqjyubfbfwfroqq.supabase.co
- **Anon Key**: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

## Running Both Services
For development, run both frontend and backend:

1. **Terminal 1 - Backend**:
   ```powershell
   cd backend
   npm install
   npm run dev
   ```

2. **Terminal 2 - Frontend**:
   ```powershell
   npm install
   npm run dev
   ```

## Supabase Functions
The Edge Functions are also updated to use the new database credentials. They will automatically use environment variables when deployed.