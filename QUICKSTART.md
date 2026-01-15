# ⚡ Quick Start - Do This Now!

## Step 1: Update Database Password (1 minute)

1. Open file: `D:\TESTs\Hancod\inventory-management\.env`
2. Find line: `DB_PASSWORD=your_password`
3. Replace `your_password` with your actual PostgreSQL password
4. Save the file

Example:
```
DB_PASSWORD=postgres123
```

---

## Step 2: Set Up Database (2 minutes)

### Option A: Using PowerShell Script (Easiest!)
```powershell
cd D:\TESTs\Hancod\inventory-management
.\setup-database.ps1
```

### Option B: Manual Commands
```powershell
psql -U postgres -c "CREATE DATABASE inventory_db;"
psql -U postgres -d inventory_db -f database\schema.sql
```

You should see:
- ✅ "Database created"
- ✅ 3 businesses inserted
- ✅ 3 products inserted
- ✅ 8 inventory batches inserted

---

## Step 3: Start the Server (1 minute)

```powershell
cd D:\TESTs\Hancod\inventory-management
npm run dev
```

**Success indicators:**
```
🚀 Inventory Management System
📡 Server running on http://localhost:3000
✅ Database connected successfully
```

---

## Step 4: Test with Browser (30 seconds)

Open in browser: **http://localhost:3000/health**

Should see:
```json
{
  "success": true,
  "message": "Inventory Management System is running",
  "timestamp": "..."
}
```

✅ **System is working!**

---

## Step 5: Test APIs with Postman (5 minutes)

1. Open Postman
2. Import → File → `postman/collection.json`
3. Click on collection "Inventory Management System"
4. Run these requests in order:

   ✅ **Health Check** → Should return success  
   ✅ **Get Business Details** → See Business A with FIFO mode  
   ✅ **Get Stock Summary** → See 45 total units across 3 batches  
   ✅ **Create Sale - FIFO Mode** (15 units) → Should deduct from BATCH-01 and BATCH-02  
   ✅ **Get Stock Summary** again → See updated quantities  

---

## ✅ If All Tests Pass

You're ready for GitHub submission!

**Next:** Follow `GIT_GUIDE.md` to push to GitHub

**Then:** Use email template in `submission_checklist.md`

---

## 🚨 Troubleshooting

**Database connection error?**
- Check PostgreSQL is running
- Verify password in `.env` is correct
- Try: `psql -U postgres -c "SELECT 1;"`

**Port 3000 already in use?**
- Change `PORT=3000` to `PORT=3001` in `.env`
- Or stop other servers using port 3000

**Module not found?**
- Run: `npm install` again

---

## 📞 Current Status

- [x] npm packages installed
- [x] .env file created
- [ ] Database password updated in .env
- [ ] Database created
- [ ] Server started successfully
- [ ] APIs tested

**Complete the unchecked items above, then you're done!**
