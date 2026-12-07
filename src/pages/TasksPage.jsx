import { useEffect, useState } from 'react'
import TaskCard from '../components/TaskCard'
import TaskCreationForm from '../components/TaskCreationForm'
import ActivityFeed from '../components/ActivityFeed'
import { api } from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import { useSocket } from '../contexts/SocketContext'

export default function TasksPage() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [filterStatus, setFilterStatus] = useState('')
  const { isMember, isAdmin } = useAuth()
  const { socket } = useSocket()

  useEffect(() => {
    void loadTasks()
  }, [])

  useEffect(() => {
    if (!socket) return

    function handleTaskUpdate({ action, task }) {
      if (!task?._id) return
      setTasks((prev) => {
        if (action === 'created') {
          if (prev.some((t) => t._id === task._id)) return prev
          return [task, ...prev]
        }
        if (action === 'updated' || action === 'status_changed') {
          return prev.map((t) => (t._id === task._id ? task : t))
        }
        if (action === 'deleted') {
          return prev.filter((t) => t._id !== task._id)
        }
        return prev
      })
    }

    socket.on('task_update', handleTaskUpdate)
    return () => socket.off('task_update', handleTaskUpdate)
  }, [socket])

  async function loadTasks() {
    try {
      setLoading(true)
      setError(null)
      const response = await api.get('/api/tasks')
      setTasks(response.data || [])
    } catch (err) {
      setError(err.message || 'Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(data) {
    try {
      setError(null)
      const response = await api.post('/api/tasks', data)
      const created = response.data
      setTasks((prev) => (prev.some((t) => t._id === created._id) ? prev : [created, ...prev]))
      setShowForm(false)
    } catch (err) {
      setError(err.message || 'Failed to create task')
    }
  }

  function handleTaskUpdate(updatedTask) {
    setTasks((prev) => prev.map((t) => (t._id === updatedTask._id ? updatedTask : t)))
  }

  async function handleStatusChange(taskId, status) {
    try {
      setError(null)
      const response = await api.put(`/api/tasks/${taskId}`, { status })
      handleTaskUpdate(response.data)
    } catch (err) {
      setError(err.message || 'Failed to update task status')
    }
  }

  async function handleDelete(taskId) {
    try {
      setError(null)
      await api.delete(`/api/tasks/${taskId}`)
      setTasks((prev) => prev.filter((t) => t._id !== taskId))
    } catch (err) {
      setError(err.message || 'Failed to delete task')
    }
  }

  const visibleTasks = filterStatus
    ? tasks.filter((t) => t.status === filterStatus)
    : tasks

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div className="xl:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h1 className="text-xl font-bold text-gray-800">Tasks</h1>
          <div className="flex items-center gap-3">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <option value="">All Statuses</option>
              <option value="todo">Todo</option>
              <option value="in-progress">In Progress</option>
              <option value="done">Done</option>
            </select>
            {isMember && (
              <button
                onClick={() => setShowForm((v) => !v)}
                className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition-colors"
              >
                {showForm ? 'Close' : '+ New Task'}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {showForm && isMember && (
          <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 shadow-sm">
            <h2 className="font-semibold text-gray-700 mb-4">Create New Task</h2>
            <TaskCreationForm onSubmit={handleCreate} onCancel={() => setShowForm(false)} />
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 h-40 animate-pulse" />
            ))}
          </div>
        ) : visibleTasks.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-500">
            <p className="text-sm font-medium">No tasks found</p>
            {isMember && (
              <p className="text-xs mt-1">Click &ldquo;+ New Task&rdquo; to create your first workspace task.</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {visibleTasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                canEdit={isMember}
                canDelete={isAdmin}
                onTaskUpdate={handleTaskUpdate}
                onStatusChange={handleStatusChange}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      <div className="xl:col-span-1">
        <ActivityFeed maxItems={15} />
      </div>
    </div>
  )
}
