# AI Task Auto-Summarizer - Quick Start Guide

## 🎯 Goal

Add AI-powered task summaries to help teams quickly understand task objectives.

## 📋 Prerequisites

- Backend and frontend servers running
- OpenAI API key (optional - works without it)
- Authenticated user account (member or admin role)

## 🚀 Quick Setup (5 minutes)

### Step 1: Get OpenAI API Key (Optional)

If you want real AI summaries:

1. Go to https://platform.openai.com/api-keys
2. Sign in or create account
3. Click "Create new secret key"
4. Copy the key (starts with `sk-`)

**Note**: The feature works without an API key using fallback summaries!

### Step 2: Configure Backend

Add to `pulseworks-backend/.env`:

```env
# Add these lines (or skip if no API key)
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-3.5-turbo
```

### Step 3: Restart Backend

```bash
# Stop the current backend (Ctrl+C)
cd pulseworks-backend
npm run dev
```

You should see:
```
MongoDB connected
Server running on port 5000
```

### Step 4: Test It!

1. **Open your browser** to http://localhost:5173
2. **Login** to your account
3. **Go to Tasks page**
4. **Find any task card**
5. **Click "AI Summarize" button**
6. **Wait 2-3 seconds**
7. **See the AI-generated summary appear!** ✨

## 🎨 What You'll See

### Before AI Summary:
```
┌─────────────────────────────────┐
│ 🔴 Fix authentication bug       │
│ Users cannot login with...      │
│ Status: in-progress             │
│ [AI Summarize Button]           │
└─────────────────────────────────┘
```

### After AI Summary:
```
┌─────────────────────────────────┐
│ 🔴 Fix authentication bug       │
│ Users cannot login with...      │
│ Status: in-progress             │
│                                 │
│ ┌─────────────────────────┐   │
│ │ ⚡ AI Summary           │   │
│ │ Critical auth bug...    │   │
│ │ Generated: 2m ago       │   │
│ └─────────────────────────┘   │
└─────────────────────────────────┘
```

## 🧪 Testing

### Test 1: Generate Summary

1. Navigate to Tasks page
2. Click "AI Summarize" on any task
3. Wait for the summary to appear
4. Verify it makes sense

### Test 2: Rate Limiting

1. Click "AI Summarize" on 10 different tasks quickly
2. Try an 11th task
3. Should see: "Too many requests. Please wait 15 minutes"

### Test 3: Remove Summary

1. Click the ❌ icon on a generated summary
2. Summary should disappear
3. "AI Summarize" button appears again

### Test 4: Admin Stats (If you're an admin)

1. Go to Analytics page
2. See AI usage statistics
3. View recent summaries

## 📊 API Endpoints

### Generate Summary
```http
POST /api/ai/summarize/:taskId
```

### Get Suggestions
```http
POST /api/ai/suggest
Body: { "description": "task description" }
```

### Admin: Batch Summarize
```http
POST /api/ai/batch-summarize
Body: { "taskIds": ["id1", "id2"] }
```

### Admin: Statistics
```http
GET /api/ai/stats
```

## 🔧 Configuration

### Without OpenAI API Key

The system works automatically using fallback summaries:
- No setup required
- Free to use
- Basic format summaries
- No rate limit costs

### With OpenAI API Key

Better summaries with AI:
- More intelligent and contextual
- Actionable insights
- Professional tone
- Costs ~$0.0001 per summary (GPT-3.5)

### Rate Limits

**Default**: 10 AI requests per 15 minutes per user

To change, edit `pulseworks-backend/src/middleware/rateLimiter.js`:

```javascript
const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 10,                    // 10 requests
  // ...
})
```

## 💰 Cost Tracking

### GPT-3.5-Turbo (Recommended)
- **Cost per summary**: ~$0.0001 (0.01 cents)
- **100 summaries**: ~$0.01
- **1,000 summaries**: ~$0.10
- **10,000 summaries**: ~$1.00

### GPT-4 (Premium)
- **Cost per summary**: ~$0.009 (0.9 cents)
- **100 summaries**: ~$0.90
- **1,000 summaries**: ~$9.00

**Budget Tip**: Start with GPT-3.5-turbo and upgrade if needed.

## 🎯 Use Cases

### 1. Daily Standup
Generate summaries for all tasks before standup meeting

### 2. Sprint Planning
Quickly understand task scope without reading full descriptions

### 3. Task Handoff
Get instant summary when task is assigned to you

### 4. Status Reports
AI summaries provide executive-level overview

### 5. Project Documentation
Export tasks with AI summaries for documentation

## ⚠️ Troubleshooting

### Button doesn't appear
- **Check**: Are you logged in as member or admin?
- **Solution**: Viewers cannot generate summaries

### "OpenAI API key not configured"
- **Check**: Is `OPENAI_API_KEY` in `.env`?
- **Solution**: Add API key OR continue using fallback mode

### "Too many requests"
- **Check**: Made 10+ requests in 15 minutes?
- **Solution**: Wait 15 minutes or ask admin to adjust rate limit

### Summary is poor quality
- **Solutions**:
  - Switch to GPT-4: `OPENAI_MODEL=gpt-4`
  - Write more detailed task descriptions
  - Check task has all fields filled

### Backend crashes after adding AI routes
- **Check**: Did you install dependencies?
- **Solution**:
  ```bash
  cd pulseworks-backend
  npm install express-rate-limit openai axios
  npm run dev
  ```

## 🔒 Security Notes

1. **API Key**: Never commit to git (already in `.gitignore`)
2. **Rate Limiting**: Prevents abuse and runaway costs
3. **Privacy**: Task data sent to OpenAI (review their policy)
4. **Access Control**: Only authenticated members+ can use AI

## 📚 Next Steps

1. ✅ Test basic summary generation
2. ✅ Test rate limiting
3. ✅ Check admin statistics
4. 📖 Read full docs: `AI_FEATURE_README.md`
5. 🎨 Customize prompts in `aiService.js`
6. 📊 Monitor usage and costs

## 🎉 You're Done!

Your AI Task Auto-Summarizer is now fully operational!

**What's working:**
- ✅ AI summary generation
- ✅ Rate limiting (10 per 15 min)
- ✅ Fallback mode (no API key needed)
- ✅ Admin statistics
- ✅ Remove summaries
- ✅ Beautiful UI

**Try it now**: Go generate your first AI summary! 🚀

---

**Need help?** See `AI_FEATURE_README.md` for detailed documentation.
