# Railway Environment Variables Setup

## Problem
The server is failing to start because `DATABASE_URL` is not found, even though Railway provides MySQL connection variables.

## Solution
The code now automatically maps Railway's MySQL variables to `DATABASE_URL`. However, you still need to ensure the MySQL service is properly connected.

## Steps to Fix in Railway

### Step 1: Connect MySQL Service
1. Go to your Railway project dashboard
2. Click on your **app service** (not MySQL service)
3. Go to **Variables** tab
4. Look for `MYSQL_URL` or `MYSQL_PUBLIC_URL` - these should be automatically created when MySQL service is connected
5. If they don't exist:
   - Go back to project dashboard
   - Click on **MySQL service**
   - Click **Settings** → **Connect** or **Generate Connection URL**
   - Copy the connection string
   - Go back to your **app service** → **Variables**
   - Add new variable: `DATABASE_URL` = (paste connection string)

### Step 2: Alternative - Set DATABASE_URL Directly
If `MYSQL_URL` is not available, you can set `DATABASE_URL` directly:

1. In Railway dashboard → Your app service → Variables
2. Click **+ New Variable**
3. Name: `DATABASE_URL`
4. Value: `mysql://root:password@host:port/database`
   - Get the actual values from MySQL service settings

### Step 3: Required Variables
Make sure these are set:

**Required:**
- `DATABASE_URL` (or `MYSQL_URL` which auto-maps)
- `NODE_ENV=production`
- `SESSION_SECRET` (any random string)
- `JWT_SECRET` (any random string)

**Optional:**
- `REDIS_URL` (for session storage - only if using Redis)

## How Auto-Mapping Works

The code automatically tries to map in this order:
1. `DATABASE_URL` (if already set, use it)
2. `MYSQL_URL` → `DATABASE_URL`
3. `MYSQL_PUBLIC_URL` → `DATABASE_URL`
4. Build from individual vars: `MYSQLDATABASE`, `MYSQLHOST`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLPORT`

## Verification

After setting variables, redeploy. Check logs for:
- ✅ `Mapped MYSQL_URL to DATABASE_URL` OR
- ✅ `DATABASE_URL is already set` OR
- ✅ `Built DATABASE_URL from MySQL environment variables`

If you see ❌ `DATABASE_URL environment variable is required`, the MySQL service is not connected properly.

## Quick Fix

The fastest way to fix:
1. Railway Dashboard → Your App Service → Variables
2. Add: `DATABASE_URL` = (get value from MySQL service connection string)
3. Redeploy

---

**The code will now work once DATABASE_URL or MYSQL_URL is properly set in Railway!**

