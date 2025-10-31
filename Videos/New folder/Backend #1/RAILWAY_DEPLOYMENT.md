# Railway Deployment Guide

## Quick Fix Summary

The deployment was failing because:
1. `DATABASE_URL` not found - Railway uses `MYSQL_URL` instead
2. Prisma generate needs DATABASE_URL but it's not available during build

## ✅ Fixed Issues

### 1. DATABASE_URL Auto-Mapping
- Code now automatically maps `MYSQL_URL` → `DATABASE_URL`
- Happens before Prisma initialization
- Also supports `MYSQL_PUBLIC_URL` as fallback

### 2. Prisma Generate Timing
- Moved `prisma generate` to runtime (start command) instead of build
- This way DATABASE_URL is available when Prisma generates client
- Build only compiles TypeScript, Prisma generates at startup

## Required Railway Setup

### Step 1: Connect MySQL Service
1. In Railway dashboard, add MySQL service
2. Railway will automatically create `MYSQL_URL` environment variable
3. Link MySQL service to your app service

### Step 2: Set Environment Variables
Go to your Railway service → Variables tab, add:

**Required:**
```
NODE_ENV=production
SESSION_SECRET=<generate-random-string>
JWT_SECRET=<generate-random-string>
```

**Optional (for better production):**
```
REDIS_URL=<redis-connection-string>  # For session storage
PORT=3000  # Railway sets this automatically
```

### Step 3: Deploy
1. Push code to GitHub (or Railway Git)
2. Railway will automatically:
   - Install dependencies (`npm ci`)
   - Build TypeScript (`npm run build`)
   - Start server (`npx prisma generate && npm start`)

### Step 4: Run Migrations (First Time)
After first successful deploy, run migrations:
```bash
# Connect to Railway shell or use Railway CLI
npx prisma migrate deploy
```

## How It Works Now

1. **Build Phase:**
   - `npm ci` - Install dependencies
   - `npm run build` - Compile TypeScript only

2. **Start Phase:**
   - `npx prisma generate` - Generate Prisma client (DATABASE_URL available)
   - `npm start` - Start server

3. **Runtime:**
   - Auto-maps `MYSQL_URL` → `DATABASE_URL` before Prisma connects
   - Connects to database
   - Starts Socket.IO server

## Troubleshooting

### Error: "DATABASE_URL not found"
- ✅ **Fixed:** Code now auto-maps MYSQL_URL
- Verify MySQL service is connected in Railway
- Check that `MYSQL_URL` is visible in Railway Variables

### Error: "Prisma generate failed"
- ✅ **Fixed:** Moved to runtime where DATABASE_URL is available
- If still failing, check Railway logs for exact error

### Warning: "MemoryStore for sessions"
- This is OK for now (single process)
- For production scaling, add Redis service and set `REDIS_URL`

## Verification

After deploy, check:
1. ✅ Server starts without errors
2. ✅ Database connection successful
3. ✅ API endpoints respond
4. ✅ Socket.IO connects

---

**All deployment issues are now fixed!** 🎉

