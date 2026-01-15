# Quick Setup Guide

## Step 1: Install Dependencies ✅
```powershell
npm install
```

## Step 2: Set Up Database

### Option A: Using pgAdmin
1. Open pgAdmin
2. Right-click on "Databases" → Create → Database
3. Name: `inventory_db`
4. Right-click on `inventory_db` → Query Tool
5. Open `database/schema.sql` and execute

### Option B: Using psql Command Line
```powershell
# Create database
psql -U postgres -c "CREATE DATABASE inventory_db;"

# Run schema
psql -U postgres -d inventory_db -f database/schema.sql
```

## Step 3: Configure Environment

1. Copy `.env.example` to `.env`:
```powershell
copy .env.example .env
```

2. Edit `.env` with your PostgreSQL details:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=inventory_db
DB_USER=postgres
DB_PASSWORD=your_actual_password
PORT=3000
```

## Step 4: Start Server

```powershell
npm run dev
```

You should see:
```
🚀 Inventory Management System
📡 Server running on http://localhost:3000
✅ Database connected successfully
```

## Step 5: Test APIs

### Quick Test with Browser
Open: http://localhost:3000/health

Should return:
```json
{
  "success": true,
  "message": "Inventory Management System is running",
  "timestamp": "..."
}
```

### Full Testing with Postman
1. Open Postman
2. Import `postman/collection.json`
3. Run requests in order:
   - Health Check
   - Get Business Details
   - Create Sale - FIFO Mode
   - Get Stock Summary

## Troubleshooting

### Database Connection Error
- Check PostgreSQL is running
- Verify credentials in `.env`
- Ensure database `inventory_db` exists

### Port Already in Use
- Change `PORT=3000` to `PORT=3001` in `.env`

### Module Not Found
- Run `npm install` again
- Delete `node_modules` and `package-lock.json`, then `npm install`
