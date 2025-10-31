# Railway Deployment Fixes

## Fixed Issues

### 1. DATABASE_URL Environment Variable
**Problem:** Railway provides `MYSQL_URL` but Prisma expects `DATABASE_URL`

**Solution:**
- Auto-mapping `MYSQL_URL` → `DATABASE_URL` in `src/config/env.ts`
- This happens BEFORE Prisma client initialization
- Also supports `MYSQL_PUBLIC_URL` as fallback

### 2. Session Store Warning
**Problem:** MemoryStore warning in production

**Solution:**
- Uses Redis store if `REDIS_URL` is available
- Falls back to MemoryStore if Redis not available (with warning)
- For production, add Redis service in Railway and set `REDIS_URL`

### 3. Prisma Generate
**Problem:** Prisma client needs to be generated during build

**Solution:**
- Added `postinstall` script to run `prisma generate`
- Build script includes `npx prisma generate`
- Railway will automatically generate Prisma client

## Required Railway Environment Variables

### Must Have:
```
DATABASE_URL (or MYSQL_URL will be auto-mapped)
NODE_ENV=production
SESSION_SECRET=your-random-secret
JWT_SECRET=your-jwt-secret
```

### Optional (for better production):
```
REDIS_URL=redis://... (for session storage)
PORT=3000 (Railway sets automatically)
```

## How to Deploy

1. **Push to Railway** - Railway will automatically:
   - Install dependencies (`npm ci`)
   - Run `postinstall` (generates Prisma client)
   - Build TypeScript (`npm run build`)
   - Start server (`npm start`)

2. **Set Environment Variables** in Railway dashboard:
   - Go to your service → Variables
   - Add `DATABASE_URL` (or ensure `MYSQL_URL` is set - it will auto-map)
   - Add `SESSION_SECRET` and `JWT_SECRET`
   - Set `NODE_ENV=production`

3. **Run Migrations** (first time only):
   ```bash
   npx prisma migrate deploy
   ```

## Testing Locally

To test Railway-like environment locally:
```bash
export MYSQL_URL="mysql://..."
export NODE_ENV="production"
npm start
```

The app will automatically map `MYSQL_URL` to `DATABASE_URL`.

