const OpenAI = require('openai')

// Initialize OpenAI client
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null

/**
 * Generate AI summary for a task
 * @param {Object} task - Task object with title, description, priority, status
 * @returns {Promise<Object>} Summary text and metadata
 */
async function generateTaskSummary(task) {
  if (!openai) {
    throw new Error('OpenAI API key not configured')
  }

  const prompt = `You are a professional task management assistant. Analyze the following task and provide a concise, actionable summary (2-3 sentences max).

Task Title: ${task.title}
Description: ${task.description}
Priority: ${task.priority}
Status: ${task.status}
Assignee: ${task.assignee}
Due Date: ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not set'}

Provide a summary that:
1. Highlights the key objective
2. Notes any important constraints or priorities
3. Suggests next steps if applicable

Summary:`

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful task management assistant that creates concise, actionable summaries.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 150,
      temperature: 0.7,
    })

    const summaryText = completion.choices[0]?.message?.content?.trim()

    if (!summaryText) {
      throw new Error('No summary generated')
    }

    return {
      text: summaryText,
      model: completion.model,
      usage: completion.usage,
    }
  } catch (error) {
    console.error('OpenAI API Error:', error.message)
    throw new Error(`Failed to generate summary: ${error.message}`)
  }
}

/**
 * Generate task suggestions based on description
 * @param {string} description - Task description
 * @returns {Promise<Object>} Suggestions for title, priority, etc.
 */
async function generateTaskSuggestions(description) {
  if (!openai) {
    throw new Error('OpenAI API key not configured')
  }

  const prompt = `Based on this task description, suggest:
1. A concise title (max 10 words)
2. Priority level (low/medium/high)
3. Estimated time to complete

Description: ${description}

Respond in JSON format:
{
  "title": "suggested title",
  "priority": "low|medium|high",
  "estimatedTime": "time estimate"
}`

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a task management expert. Respond only with valid JSON.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 100,
      temperature: 0.5,
    })

    const responseText = completion.choices[0]?.message?.content?.trim()
    const suggestions = JSON.parse(responseText)

    return suggestions
  } catch (error) {
    console.error('AI Suggestions Error:', error.message)
    throw new Error(`Failed to generate suggestions: ${error.message}`)
  }
}

/**
 * Fallback summary generator (when OpenAI is not available)
 * @param {Object} task - Task object
 * @returns {Object} Basic summary
 */
function generateFallbackSummary(task) {
  const priorityEmoji = { low: '📘', medium: '📙', high: '🔴' }
  const statusEmoji = { todo: '⏳', 'in-progress': '🔄', done: '✅' }

  const summary = `${priorityEmoji[task.priority]} ${statusEmoji[task.status]} ${task.title} - Assigned to ${task.assignee}. ${task.description.substring(0, 100)}${task.description.length > 100 ? '...' : ''}`

  return {
    text: summary,
    model: 'fallback-generator',
    usage: { total_tokens: 0 },
  }
}

module.exports = {
  generateTaskSummary,
  generateTaskSuggestions,
  generateFallbackSummary,
}
