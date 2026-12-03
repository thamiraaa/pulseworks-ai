# AI Chat Feature - Testing Guide

## ✅ Prerequisites Check

### 1. MongoDB Running?
```powershell
# Check if MongoDB is running
Get-Process -Name mongod -ErrorAction SilentlyContinue
```
**Expected**: Should show mongod process
**If not running**: Start MongoDB service

---

### 2. Backend Environment Variables Correct?

Check `pulseworks-backend/.env` has:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/pulseworks
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
```

---

### 3. Frontend Environment Variables Correct?

Check `pulseworks-ai/.env` has:
```env
VITE_API_BASE_URL=http://localhost:5000
```

---

## 🚀 Start Servers

### Terminal 1 - Backend
```powershell
cd "C:\Users\Thamira\OneDrive\Desktop\task 1\pulseworks-backend"
npm run dev
```

**Expected Output:**
```
MongoDB connected
Server running on port 5000
```

**If you see errors:**
- `MongoDB connection failed` → Start MongoDB
- `Port 5000 already in use` → Kill the process: `Stop-Process -Id (Get-NetTCPConnection -LocalPort 5000).OwningProcess -Force`
- Other errors → Copy and paste the error message

---

### Terminal 2 - Frontend
```powershell
cd "C:\Users\Thamira\OneDrive\Desktop\task 1\pulseworks-ai"
npm run dev
```

**Expected Output:**
```
VITE ready in XXX ms
Local: http://localhost:5173/
```

**If you see errors:**
- `command-lock` error → Run: `Remove-Item -Path "node_modules/.vite" -Recurse -Force` then try again
- `Port 5173 already in use` → Kill the process
- Other errors → Copy and paste the error message

---

## 🧪 Test AI Chat

### Step 1: Open Browser
Navigate to: http://localhost:5173

### Step 2: Login
- Email: `admin@example.com`
- Password: `admin123`

### Step 3: Access AI Chat

**Method 1 - Navbar Button:**
- Look for purple/gradient **"💬 AI Chat"** button in top-right of navbar
- Click it

**Method 2 - Sidebar:**
- Look for **"💬 AI Chat"** in left sidebar
- Click it

### Step 4: Verify Chat Interface

You should see:
```
┌─────────────────────────────────────────────────────┐
│  PulseWorks AI Chat                     AI Assistant│
│  Your intelligent workspace assistant               │
├─────────────────────────────────────────────────────┤
│                                                     │
│  [Assistant] Hello! I'm PulseWorks AI 👋          │
│              How can I help you today?             │
│                                                     │
│                                                     │
│                                                     │
│                                                     │
├─────────────────────────────────────────────────────┤
│  [Ask PulseWorks AI anything...]         [Send →]  │
└─────────────────────────────────────────────────────┘
```

**Left Sidebar should show:**
- "+ New Chat" button
- "Previous Chats" section

---

## 🐛 Common Errors & Fixes

### Error: "Cannot read property 'messages' of null"

**Cause**: Chat session not loading
**Fix**: 
1. Check browser console (F12)
2. Look for API error
3. Verify backend is running
4. Check CORS settings

### Error: "Failed to load sessions"

**Cause**: API not reachable
**Fix**:
1. Verify backend is on port 5000
2. Check `VITE_API_BASE_URL=http://localhost:5000` in `.env`
3. Restart frontend after changing `.env`

### Error: 404 on /api/chat/sessions

**Cause**: Chat routes not registered
**Fix**:
1. Verify `server.js` has: `app.use('/api/chat', chatRoutes)`
2. Restart backend

### Error: "Authentication required"

**Cause**: Not logged in
**Fix**: 
1. Login first
2. Check cookies are enabled
3. Verify `credentials: true` in backend CORS config

---

## 📋 Checklist

Before reporting an error, verify:

- [ ] MongoDB is running
- [ ] Backend shows "Server running on port 5000"
- [ ] Frontend shows "Local: http://localhost:5173/"
- [ ] You can login successfully
- [ ] Browser console has no errors (F12 → Console)
- [ ] Network tab shows requests to localhost:5000 (F12 → Network)

---

## 🔍 How to Report Errors

If chat still doesn't work, provide:

### 1. Backend Terminal Output
Copy everything from backend terminal after starting

### 2. Frontend Terminal Output  
Copy everything from frontend terminal after starting

### 3. Browser Console Errors
1. Press F12
2. Go to Console tab
3. Try to access chat
4. Copy any red error messages

### 4. Network Errors
1. Press F12
2. Go to Network tab
3. Try to access chat
4. Find failed requests (red)
5. Click on them and copy Response

---

## ✅ Success Indicators

Chat is working when:

1. ✅ You see "+ New Chat" button
2. ✅ You see welcome message from AI
3. ✅ You can type a message
4. ✅ Clicking "Send" shows your message
5. ✅ AI responds within 2-5 seconds
6. ✅ Chat appears in "Previous Chats" list

---

## 💡 Quick Test Message

Try sending: **"What is AI?"**

**Expected Response** (with OpenAI):
- Intelligent, contextual answer about AI

**Expected Response** (without OpenAI key):
- Fallback message about configuring API key

---

## 📞 Still Not Working?

Provide this information:

1. **Error message** (exact text)
2. **Where you see it** (browser/terminal)
3. **What you clicked** before the error
4. **Screenshot** (if possible)

Then I can give you a specific fix!
