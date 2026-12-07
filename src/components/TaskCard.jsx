import AISummaryButton from './AISummaryButton'
import TaskAttachment from './TaskAttachment'
import { api } from '../api/client'

const PRIORITY_STYLES = {
  low: 'bg-green-100 text-green-700',
  medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-red-100 text-red-700',
}

const STATUS_STYLES = {
  todo: 'bg-gray-100 text-gray-600',
  'in-progress': 'bg-blue-100 text-blue-700',
  done: 'bg-emerald-100 text-emerald-700',
}

export default function TaskCard({
  task,
  canEdit = false,
  canDelete = false,
  onTaskUpdate,
  onStatusChange,
  onDelete,
}) {
  function handleSummaryGenerated(summary) {
    if (onTaskUpdate) {
      onTaskUpdate({ ...task, aiSummary: summary })
    }
  }

  function handleAttachmentUploaded(attachments) {
    if (onTaskUpdate) {
      onTaskUpdate({ ...task, attachments })
    }
  }

  async function handleRemoveAttachment(publicId) {
    try {
      const encodedId = encodeURIComponent(publicId)
      const response = await api.delete(`/api/upload/${task._id}/${encodedId}`)
      if (onTaskUpdate) {
        onTaskUpdate({
          ...task,
          attachments: response.data ?? (task.attachments || []).filter((a) => a.publicId !== publicId),
        })
      }
    } catch (err) {
      console.error('Failed to delete attachment:', err)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-gray-800 text-sm">{task.title}</h3>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_STYLES[task.priority]}`}>
            {task.priority}
          </span>
          {canDelete && onDelete && (
            <button
              onClick={() => onDelete(task._id)}
              className="text-xs text-red-500 hover:text-red-700 font-medium"
              title="Delete task (Admin only)"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-gray-500 line-clamp-3">{task.description}</p>

      <div className="flex items-center justify-between gap-2 mt-1">
        {canEdit && onStatusChange ? (
          <select
            value={task.status}
            onChange={(e) => onStatusChange(task._id, e.target.value)}
            className={`text-xs px-2 py-0.5 rounded-full font-medium border-0 cursor-pointer ${STATUS_STYLES[task.status]}`}
          >
            <option value="todo">todo</option>
            <option value="in-progress">in-progress</option>
            <option value="done">done</option>
          </select>
        ) : (
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLES[task.status]}`}>
            {task.status}
          </span>
        )}
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span>👤 {task.assignee}</span>
          <span>📅 {new Date(task.dueDate).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Attachments */}
      {task.attachments?.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {task.attachments.map((att) => (
            <div key={att.publicId} className="relative group">
              <a href={att.url} target="_blank" rel="noreferrer">
                <img
                  src={att.url}
                  alt={att.originalName || 'Task attachment'}
                  className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                />
              </a>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => handleRemoveAttachment(att.publicId)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-xs hidden group-hover:flex items-center justify-center"
                  title="Remove attachment"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {canEdit && task._id && (
        <TaskAttachment taskId={task._id} onUploaded={handleAttachmentUploaded} />
      )}

      {/* AI Summary Section */}
      {task._id && (
        <AISummaryButton task={task} onSummaryGenerated={handleSummaryGenerated} />
      )}
    </div>
  )
}
