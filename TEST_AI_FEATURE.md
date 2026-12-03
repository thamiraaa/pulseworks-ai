# AI Feature Testing Guide

## Test Checklist

Use this checklist to verify the AI Task Auto-Summarizer feature is working correctly.

## ✅ Backend Tests

### 1. Server Starts Successfully

```bash
cd pulseworks-backend
npm run dev
```

**Expected Output:**
```
MongoDB connected
Server running on port 5000
```

**Status:** [ ] Pass [ ] Fail

---

### 2. AI Routes are Registered

Check server logs for route registration.

**Expected:** No errors about missing routes

**Status:** [ ] Pass [ ] Fail

---

### 3. Test Health Endpoint

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/health"
```

**Expected Output:**
```json
{
  "status": "ok",
  "env": "development"
}
```

**Status:** [ ] Pass [ ] Fail

---

### 4. Test AI Summarize (Requires Auth)

First, login to get cookies:

```powershell
# Register or login
$response = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/login" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body '{"email":"admin@example.com","password":"admin123"}' `
  -SessionVariable session `
  -UseBasicParsing

# Create a test task
$taskResponse = Invoke-RestMethod -Uri "http://localhost:5000/api/tasks" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body '{"title":"Test Task","description":"This is a test task for AI summarization","priority":"high","status":"todo","assignee":"Test User","dueDate":"2024-12-31"}' `
  -WebSession $session

$taskId = $taskResponse.data._id

# Generate AI summary
Invoke-RestMethod -Uri "http://localhost:5000/api/ai/summarize/$taskId" `
  -Method POST `
  -WebSession $session
```

**Expected Output:**
```json
{
  "success": true,
  "message": "Summary generated successfully",
  "data": {
    "summary": {
      "text": "...",
      "generatedAt": "...",
      "model": "gpt-3.5-turbo" or "fallback-generator"
    }
  }
}
```

**Status:** [ ] Pass [ ] Fail

---

### 5. Test Rate Limiting

Make 11 requests quickly:

```powershell
# Using same $taskId and $session from above
1..11 | ForEach-Object {
  Write-Host "Request $_"
  try {
    Invoke-RestMethod -Uri "http://localhost:5000/api/ai/summarize/$taskId" `
      -Method POST `
      -WebSession $session
  } catch {
    Write-Host "Error: $_"
  }
}
```

**Expected:** Request 11 should return 429 (Too Many Requests)

**Status:** [ ] Pass [ ] Fail

---

### 6. Test AI Suggestions

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/ai/suggest" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body '{"description":"Need to implement user authentication with JWT tokens and session management"}' `
  -WebSession $session
```

**Expected Output:**
```json
{
  "success": true,
  "data": {
    "title": "...",
    "priority": "medium",
    "estimatedTime": "..."
  }
}
```

**Status:** [ ] Pass [ ] Fail

---

### 7. Test Admin Stats

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/ai/stats" `
  -WebSession $session
```

**Expected Output:**
```json
{
  "success": true,
  "data": {
    "totalTasks": 1,
    "tasksWithSummary": 1,
    "summaryPercentage": "100.00",
    "recentSummaries": [...]
  }
}
```

**Status:** [ ] Pass [ ] Fail

---

### 8. Test Remove Summary

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/ai/summary/$taskId" `
  -Method DELETE `
  -WebSession $session
```

**Expected Output:**
```json
{
  "success": true,
  "message": "AI summary removed"
}
```

**Status:** [ ] Pass [ ] Fail

---

## ✅ Frontend Tests

### 1. Frontend Starts Successfully

```bash
cd pulseworks-ai
npm run dev
```

**Expected Output:**
```
VITE ready in XXX ms
Local: http://localhost:5173/
```

**Status:** [ ] Pass [ ] Fail

---

### 2. AI Summary Button Appears

1. Open browser to http://localhost:5173
2. Login with your credentials
3. Navigate to Tasks page
4. Find a task card

**Expected:** "AI Summarize" button is visible on task cards

**Status:** [ ] Pass [ ] Fail

---

### 3. Generate Summary (UI)

1. Click "AI Summarize" button on a task
2. Wait 2-3 seconds

**Expected:**
- Button shows "Generating..." with spinner
- After completion, AI summary box appears
- Summary text is displayed
- Generation timestamp is shown
- "X" remove button appears

**Status:** [ ] Pass [ ] Fail

---

### 4. Summary Persists on Refresh

1. After generating a summary, refresh the page
2. Navigate back to tasks

**Expected:** AI summary is still visible

**Status:** [ ] Pass [ ] Fail

---

### 5. Remove Summary (UI)

1. Click the "X" button on an AI summary
2. Summary disappears
3. "AI Summarize" button reappears

**Expected:** Summary is removed and button reappears

**Status:** [ ] Pass [ ] Fail

---

### 6. Rate Limit Message (UI)

1. Generate summaries on 10 different tasks quickly
2. Try an 11th task

**Expected:**
- Error message appears: "Too many requests..."
- Button is disabled temporarily

**Status:** [ ] Pass [ ] Fail

---

### 7. Admin Stats Panel (If Admin)

1. Navigate to Analytics or Settings page
2. Look for AI Stats Panel

**Expected:**
- Panel shows total tasks
- Shows tasks with AI summaries
- Shows coverage percentage
- Lists recent summaries

**Status:** [ ] Pass [ ] Fail

---

### 8. Non-Member Cannot Generate

1. Logout
2. Register as a "viewer" role user
3. Navigate to tasks

**Expected:** "AI Summarize" button does NOT appear

**Status:** [ ] Pass [ ] Fail

---

## ✅ Integration Tests

### 1. End-to-End Flow

1. Create a new task via UI
2. Immediately generate AI summary
3. View the summary
4. Update the task
5. Regenerate summary
6. Remove summary
7. Generate again

**Expected:** All steps work smoothly

**Status:** [ ] Pass [ ] Fail

---

### 2. Multiple Users

1. User A generates summary on Task 1
2. User B views Task 1
3. User B sees User A's summary
4. User B generates new summary
5. User A refreshes and sees updated summary

**Expected:** Summaries are shared and updated correctly

**Status:** [ ] Pass [ ] Fail

---

### 3. Fallback Mode

1. Stop backend
2. Remove `OPENAI_API_KEY` from `.env`
3. Restart backend
4. Generate a summary

**Expected:** Fallback summary is generated (basic format)

**Status:** [ ] Pass [ ] Fail

---

## ✅ Error Handling Tests

### 1. Invalid Task ID

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/ai/summarize/invalid-id" `
  -Method POST `
  -WebSession $session
```

**Expected:** 404 or 400 error with message

**Status:** [ ] Pass [ ] Fail

---

### 2. Unauthenticated Request

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/ai/summarize/some-id" `
  -Method POST
```

**Expected:** 401 Unauthorized

**Status:** [ ] Pass [ ] Fail

---

### 3. Missing Description in Suggestions

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/ai/suggest" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body '{"description":""}' `
  -WebSession $session
```

**Expected:** 400 Bad Request with validation message

**Status:** [ ] Pass [ ] Fail

---

### 4. Network Error Handling (UI)

1. Stop backend server
2. Try to generate AI summary in UI

**Expected:**
- Error message appears
- User-friendly error shown
- No crash

**Status:** [ ] Pass [ ] Fail

---

## ✅ Performance Tests

### 1. Summary Generation Speed

Time how long it takes to generate a summary.

**Expected:**
- With OpenAI: 2-5 seconds
- Fallback mode: < 1 second

**Actual Time:** _____ seconds

**Status:** [ ] Pass [ ] Fail

---

### 2. Batch Summarize (Admin)

```powershell
# Create 5 tasks, then:
$taskIds = @("id1", "id2", "id3", "id4", "id5")
Invoke-RestMethod -Uri "http://localhost:5000/api/ai/batch-summarize" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body (@{"taskIds"=$taskIds} | ConvertTo-Json) `
  -WebSession $session
```

**Expected:** All 5 summaries generated within 15 seconds

**Status:** [ ] Pass [ ] Fail

---

## ✅ Security Tests

### 1. Rate Limit Per User

1. User A makes 10 requests
2. User B makes 1 request

**Expected:** User B's request succeeds (independent rate limits)

**Status:** [ ] Pass [ ] Fail

---

### 2. Role-Based Access

**Test as Viewer:**
```powershell
# Login as viewer
# Try to generate summary
```

**Expected:** 403 Forbidden

**Status:** [ ] Pass [ ] Fail

---

### 3. Admin-Only Endpoints

**Test batch-summarize as Member:**

**Expected:** 403 Forbidden

**Status:** [ ] Pass [ ] Fail

---

## 📊 Test Summary

Fill in after completing all tests:

- **Total Tests:** 30
- **Passed:** ___
- **Failed:** ___
- **Skipped:** ___

## 🐛 Issues Found

Document any issues here:

1. 
2. 
3. 

## ✅ Sign-Off

- [ ] All critical tests pass
- [ ] No major bugs found
- [ ] Feature is production-ready
- [ ] Documentation is complete

**Tested By:** ________________
**Date:** ________________
**Environment:** [ ] Development [ ] Staging [ ] Production

---

## 📝 Notes

Add any additional notes or observations:

