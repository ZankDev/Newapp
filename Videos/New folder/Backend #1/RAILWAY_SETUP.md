# Railway Deployment Setup Guide

## Setting Up DATABASE_URL

If you're deploying to Railway and the MySQL environment variables aren't automatically detected, follow these steps:

### Option 1: Manual DATABASE_URL Setup (Recommended)

1. Go to your Railway project dashboard
2. Click on your **MySQL service**
3. Go to the **"Variables"** tab
4. Find and copy the value of **`MYSQL_URL`** or **`MYSQL_PUBLIC_URL`**
   - `MYSQL_URL` is for internal connections (preferred)
   - `MYSQL_PUBLIC_URL` is for external connections
5. Click on your **app service** (the one running this backend)
6. Go to the **"Variables"** tab
7. Click **"New Variable"**
8. Add:
   - **Name**: `DATABASE_URL`
   - **Value**: Paste the MySQL URL you copied (should look like `mysql://root:password@host:port/database`)
9. Save and redeploy

### Option 2: Link MySQL Service to App Service

1. In Railway dashboard, go to your **app service**
2. Click on **"Settings"**
3. Under **"Connected Services"**, click **"Add Service"**
4. Select your **MySQL service**
5. Railway should automatically inject `MYSQL_URL` environment variable
6. Redeploy your app

### Verify Setup

After deployment, check the logs. You should see:
- ✅ `DATABASE_URL is configured`
- ✅ `Database connected successfully`

If you see errors, check:
- The MySQL service is running
- The MySQL URL format is correct (`mysql://user:password@host:port/database`)
- Special characters in password are URL-encoded

## MySQL Connection String Format

The DATABASE_URL should follow this format:
```
mysql://[username]:[password]@[host]:[port]/[database]
```

Example:
```
mysql://root:AqVpPbYaKeXKUNwKUiCpXkYRSVqNWpfL@mysql.railway.internal:3306/railway
```

## Troubleshooting

### Error: "DATABASE_URL not set"

**Solution**: Follow Option 1 above to manually set `DATABASE_URL` in your app service variables.

### Error: "Database connection failed"

**Possible causes**:
1. MySQL service is not running
2. Incorrect connection string format
3. Password contains special characters that need URL encoding
4. MySQL service is not accessible from your app service

**Solutions**:
- Verify MySQL service is running in Railway
- Use `MYSQL_URL` (internal) instead of `MYSQL_PUBLIC_URL` if both services are in the same Railway project
- Ensure password is URL-encoded (e.g., `@` becomes `%40`)

### Environment Variables Not Detected

If the auto-detection doesn't work, manually set `DATABASE_URL` using the values from your MySQL service:
- Go to MySQL service → Variables tab
- Copy `MYSQL_URL` or `MYSQL_PUBLIC_URL`
- Paste into app service → Variables tab as `DATABASE_URL`

