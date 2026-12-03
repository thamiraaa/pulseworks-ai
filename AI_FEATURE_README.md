# AI Task Auto-Summarizer Feature

## Overview

The AI Task Auto-Summarizer feature uses OpenAI's GPT models to automatically generate concise, actionable summaries of tasks. This helps teams quickly understand task objectives without reading full descriptions.

## Features

✅ **AI-Powered Summaries**: Generate intelligent task summaries using GPT-3.5-turbo or GPT-4
✅ **Rate Limiting**: Built-in rate limiting (10 requests per 15 minutes per user)
✅ **Fallback Mode**: Works without OpenAI API key (generates basic summaries)
✅ **Batch Processing**: Admins can summarize multiple tasks at once
✅ **Usage Statistics**: Track AI usage across your organization
✅ **Role-Based Access**: Only members and admins can generate summaries

## Architecture

```
Backend:
├── src/services/aiService.js       # OpenAI integration
├── src/routes/ai.js                # AI endpoints with rate limiting
├── src/middleware/rateLimiter.js   # Rate limiting middleware
└── src/models/Task.js              # Updated with aiSummary field

Frontend:
├── src/api/ai.js                   # AI API client functions
├── src/components/AISummaryButton.jsx   # Summary generation UI
└── src/components/AIStatsPanel.jsx      # Admin statistics dashboard
```

## Setup

### 1. Get OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Copy the key (it starts with `sk-`)

### 2. Configure Backend

Add to `.env`:

```env
# OpenAI Configuration
OPENAI_API_KEY=sk-your-actual-api-key-here
OPENAI_MODEL=gpt-3.5-turbo  # or gpt-4 for better results
```

**Note**: The feature works without an API key, but will use fallback summaries instead.

### 3. Restart Backend

```bash
cd pulseworks-backend
npm run dev
```

## API Endpoints

### Generate Task Summary

```http
POST /api/ai/summarize/:taskId
Authorization: Cookie (authenticated)
Rate Limit: 10 requests per 15 minutes

Response:
{
  "success": true,
  "message": "Summary generated successfully",
  "data": {
    "summary": {
      "text": "AI-generated summary text",
      "generatedAt": "2024-01-01T12:00:00.000Z",
      "generatedBy": "user_id",
      "model": "gpt-3.5-turbo"
    },
    "usage": {
      "prompt_tokens": 150,
      "completion_tokens": 50,
      "total_tokens": 200
    }
  }
}
```

### Get AI Suggestions

```http
POST /api/ai/suggest
Authorization: Cookie (authenticated)
Content-Type: application/json

Body:
{
  "description": "Need to implement user authentication with JWT tokens"
}

Response:
{
  "success": true,
  "data": {
    "title": "Implement JWT Authentication",
    "priority": "high",
    "estimatedTime": "2-3 days"
  }
}
```

### Batch Summarize (Admin Only)

```http
POST /api/ai/batch-summarize
Authorization: Cookie (authenticated, admin)
Content-Type: application/json

Body:
{
  "taskIds": ["task_id_1", "task_id_2", "task_id_3"]
}

Response:
{
  "success": true,
  "message": "Processed 3 tasks",
  "data": [
    { "taskId": "task_id_1", "success": true, "summary": {...} },
    { "taskId": "task_id_2", "success": true, "summary": {...} },
    { "taskId": "task_id_3", "success": true, "summary": {...} }
  ]
}
```

### Remove Summary

```http
DELETE /api/ai/summary/:taskId
Authorization: Cookie (authenticated)

Response:
{
  "success": true,
  "message": "AI summary removed"
}
```

### Get Statistics (Admin Only)

```http
GET /api/ai/stats
Authorization: Cookie (authenticated, admin)

Response:
{
  "success": true,
  "data": {
    "totalTasks": 100,
    "tasksWithSummary": 45,
    "summaryPercentage": "45.00",
    "recentSummaries": [...]
  }
}
```

## Rate Limiting

### AI Endpoints
- **Limit**: 10 requests per 15 minutes per user
- **Window**: 15 minutes rolling window
- **Key**: User ID (or IP if not authenticated)
- **Response**: 429 Too Many Requests

### Rate Limit Headers

```
RateLimit-Limit: 10
RateLimit-Remaining: 7
RateLimit-Reset: 1704110400
```

### Handling Rate Limits

**Frontend Example:**

```javascript
try {
  await aiApi.summarizeTask(taskId)
} catch (error) {
  if (error.status === 429) {
    alert('Too many requests. Please wait 15 minutes.')
  }
}
```

## Usage Examples

### Frontend - Generate Summary

```jsx
import { aiApi } from '../api/ai'

function TaskComponent({ task }) {
  async function handleGenerateSummary() {
    try {
      const response = await aiApi.summarizeTask(task._id)
      console.log('Summary:', response.data.summary.text)
    } catch (error) {
      console.error('Error:', error.message)
    }
  }

  return (
    <button onClick={handleGenerateSummary}>
      Generate AI Summary
    </button>
  )
}
```

### Frontend - Get Suggestions

```jsx
import { useState } from 'react'
import { aiApi } from '../api/ai'

function TaskCreationForm() {
  const [description, setDescription] = useState('')
  const [suggestions, setSuggestions] = useState(null)

  async function handleGetSuggestions() {
    if (description.length < 10) return

    try {
      const response = await aiApi.getSuggestions(description)
      setSuggestions(response.data)
    } catch (error) {
      console.error('Error:', error)
    }
  }

  return (
    <div>
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        onBlur={handleGetSuggestions}
      />
      {suggestions && (
        <div>
          <p>Suggested Title: {suggestions.title}</p>
          <p>Priority: {suggestions.priority}</p>
        </div>
      )}
    </div>
  )
}
```

### Backend - Custom AI Logic

```javascript
const { generateTaskSummary } = require('../services/aiService')

async function customSummary(taskId) {
  const task = await Task.findById(taskId)
  
  const summary = await generateTaskSummary({
    title: task.title,
    description: task.description,
    priority: task.priority,
    status: task.status,
    assignee: task.assignee,
    dueDate: task.dueDate
  })
  
  console.log('AI Summary:', summary.text)
  console.log('Model Used:', summary.model)
  console.log('Tokens:', summary.usage.total_tokens)
}
```

## Fallback Mode

If OpenAI API key is not configured, the system automatically uses fallback summaries:

```javascript
// Automatic fallback example
{
  text: "🔴 ✅ Task Title - Assigned to John. Description preview...",
  model: "fallback-generator",
  usage: { total_tokens: 0 }
}
```

This ensures the feature works even without an API key, though summaries are basic.

## Cost Estimation

### OpenAI Pricing (as of 2024)

**GPT-3.5-Turbo:**
- Input: $0.0005 per 1K tokens
- Output: $0.0015 per 1K tokens

**GPT-4:**
- Input: $0.03 per 1K tokens
- Output: $0.06 per 1K tokens

### Typical Task Summary

- **Input tokens**: ~150 tokens (task details + prompt)
- **Output tokens**: ~50 tokens (summary)
- **Total**: ~200 tokens per summary

**Cost per summary:**
- GPT-3.5: ~$0.0001 (0.01 cents)
- GPT-4: ~$0.009 (0.9 cents)

**Monthly estimate (1000 summaries):**
- GPT-3.5: ~$0.10
- GPT-4: ~$9.00

## Security & Privacy

### Data Privacy
- Task data is sent to OpenAI's API
- OpenAI does not use API data for training (as of 2024)
- Review OpenAI's data usage policy: https://openai.com/policies/api-data-usage-policies

### API Key Security
- Store in `.env` file (not in code)
- Never commit to version control
- Rotate keys regularly
- Use environment-specific keys

### Rate Limiting
- Prevents abuse and runaway costs
- User-specific limits (10 per 15 min)
- Admin override available if needed

## Monitoring

### Track Usage

```javascript
// Get stats
const response = await aiApi.getStats()

console.log('Total tasks:', response.data.totalTasks)
console.log('With summaries:', response.data.tasksWithSummary)
console.log('Coverage:', response.data.summaryPercentage + '%')
```

### Database Queries

```javascript
// Find tasks with AI summaries
db.tasks.find({ "aiSummary.text": { $exists: true } })

// Count AI usage by model
db.tasks.aggregate([
  { $match: { "aiSummary.model": { $exists: true } } },
  { $group: { _id: "$aiSummary.model", count: { $sum: 1 } } }
])

// Recent summaries
db.tasks.find({ "aiSummary.text": { $exists: true } })
  .sort({ "aiSummary.generatedAt": -1 })
  .limit(10)
```

## Troubleshooting

### "OpenAI API key not configured"

**Problem**: No API key in environment
**Solution**: Add `OPENAI_API_KEY` to `.env` file

### "Too many requests"

**Problem**: Rate limit exceeded
**Solution**: Wait 15 minutes or implement retry logic

### "Failed to generate summary"

**Problem**: OpenAI API error
**Solutions**:
- Check API key is valid
- Verify account has credits
- Check OpenAI status: https://status.openai.com
- System will automatically use fallback

### Summary quality is poor

**Solutions**:
- Switch to GPT-4: `OPENAI_MODEL=gpt-4`
- Provide more detailed task descriptions
- Adjust prompt in `aiService.js`

## Customization

### Change Summary Style

Edit `src/services/aiService.js`:

```javascript
const prompt = `You are a professional task manager. Create a brief, bullet-point summary:

Task: ${task.title}
Description: ${task.description}

Format:
- Main objective: ...
- Priority level: ...
- Key actions: ...`
```

### Adjust Rate Limits

Edit `src/middleware/rateLimiter.js`:

```javascript
const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // Change window
  max: 20,                    // Change limit
  // ... rest of config
})
```

### Use Different AI Model

In `.env`:

```env
# Options: gpt-3.5-turbo, gpt-4, gpt-4-turbo-preview
OPENAI_MODEL=gpt-4
```

## Best Practices

1. **Monitor Usage**: Check stats regularly to track adoption
2. **Set Budgets**: Configure spending limits in OpenAI dashboard
3. **Educate Users**: Train team on when to use AI summaries
4. **Quality Check**: Review generated summaries periodically
5. **Fallback Ready**: System works without API key
6. **Rate Limits**: Adjust based on team size and usage patterns
7. **Privacy**: Review what data is sent to OpenAI

## Testing

### Test AI Summary Generation

```bash
# Create a task first, then:
curl -X POST http://localhost:5000/api/ai/summarize/TASK_ID \
  -b cookies.txt
```

### Test Rate Limiting

```bash
# Make 11 requests quickly (11th should fail)
for i in {1..11}; do
  curl -X POST http://localhost:5000/api/ai/summarize/TASK_ID \
    -b cookies.txt
  echo "Request $i"
done
```

### Test Fallback Mode

```bash
# Remove OPENAI_API_KEY from .env
# Restart backend
# Generate summary - should use fallback
```

## Future Enhancements

Consider adding:
- [ ] Task categorization and tagging
- [ ] Automatic priority suggestions
- [ ] Risk assessment for tasks
- [ ] Similar task detection
- [ ] Smart task assignment recommendations
- [ ] Deadline prediction
- [ ] Dependency detection
- [ ] Progress tracking insights

## Resources

- **OpenAI Platform**: https://platform.openai.com
- **API Documentation**: https://platform.openai.com/docs
- **Pricing**: https://openai.com/pricing
- **Status**: https://status.openai.com
- **Community**: https://community.openai.com

---

**Built with OpenAI GPT-3.5-Turbo and Express.js** 🚀
